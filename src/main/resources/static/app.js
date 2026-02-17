const canvas = document.getElementById('whiteboard');
const ctx = canvas.getContext('2d');
const colorPicker = document.getElementById('colorPicker');
const widthPicker = document.getElementById('widthPicker');
const statusSpan = document.getElementById('status');
const blockBtn = document.getElementById('blockBtn');
const blockInput = document.getElementById('block-username');
const ownerControls = document.getElementById('owner-controls');
const undoBtn = document.getElementById('undoBtn');

// Configuration
const SERVER_URL = '/whiteboard-socket'; // Relative URL
const pathParts = window.location.pathname.split('/');
const WHITEBOARD_ID = pathParts[pathParts.length - 1]; // Get ID from URL /board/{id}

// State
let isDrawing = false;
let currentPath = [];
let stompClient = null;
let currentUser = null;
let currentTool = 'pen';
let startX, startY;
let snapshot;
let allStrokes = []; // Local history for undo/redraw

// Tool selection
document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        if (btn.dataset.tool) {
            document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentTool = btn.dataset.tool;
        }
    });
});

// Image upload
document.getElementById('imageInput').addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (event) {
            const img = new Image();
            img.onload = function () {
                const x = (canvas.width - 200) / 2;
                const y = (canvas.height - 200) / 2;

                // Construct stroke
                const stroke = {
                    whiteboardId: WHITEBOARD_ID,
                    userId: currentUser ? currentUser.id : null,
                    type: 'image',
                    pathData: [{ x: x, y: y, data: event.target.result, w: 200, h: 200 * (img.height / img.width) }]
                };

                // Send
                if (stompClient && stompClient.connected) {
                    stompClient.send(`/app/whiteboard/${WHITEBOARD_ID}/draw`, {}, JSON.stringify(stroke));
                }
            }
            img.src = event.target.result;
        }
        reader.readAsDataURL(file);
    }
});

// Resize canvas to fill window
function resizeCanvas() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        canvas.width = window.innerWidth - sidebar.offsetWidth;
    } else {
        canvas.width = window.innerWidth;
    }
    canvas.height = window.innerHeight;
    redrawCanvas();
}
window.addEventListener('resize', resizeCanvas);
// Call resizeCanvas after a short delay to ensure layout is computed
setTimeout(resizeCanvas, 100);

// Connect to WebSocket
function connect() {
    const socket = new SockJS(SERVER_URL);
    stompClient = Stomp.over(socket);
    stompClient.debug = null; // Disable debug logs

    stompClient.connect({}, function (frame) {
        if (statusSpan) {
            statusSpan.innerText = 'Connected';
            statusSpan.style.color = 'green';
        }

        // Subscribe to drawing events
        stompClient.subscribe(`/topic/whiteboard/${WHITEBOARD_ID}`, function (message) {
            const stroke = JSON.parse(message.body);
            allStrokes.push(stroke);
            drawRemoteStroke(stroke);
        });

        // Subscribe to history
        stompClient.subscribe(`/app/whiteboard/${WHITEBOARD_ID}/history`, function (message) {
            const history = JSON.parse(message.body);
            allStrokes = history;
            redrawCanvas();
        });

        // Subscribe to undo events
        stompClient.subscribe(`/topic/whiteboard/${WHITEBOARD_ID}/undo`, function (message) {
            const body = JSON.parse(message.body);
            if (body.undoStrokeId) {
                allStrokes = allStrokes.filter(s => s.id !== body.undoStrokeId);
                redrawCanvas();
            }
        });

    }, function (error) {
        console.error("STOMP error", error);
        if (statusSpan) {
            statusSpan.innerText = 'Disconnected';
            statusSpan.style.color = 'red';
        }
        if (error.headers && error.headers.message && error.headers.message.includes("blocked")) {
            alert("You have been blocked from this whiteboard.");
            window.location.href = "/dashboard.html";
        } else {
            setTimeout(connect, 5000);
        }
    });
}

// Undo Button
if (undoBtn) {
    undoBtn.addEventListener('click', () => {
        if (stompClient && stompClient.connected) {
            stompClient.send(`/app/whiteboard/${WHITEBOARD_ID}/undo`, {}, JSON.stringify({}));
        }
    });
}

// Check current user and board ownership
async function checkOwnership() {
    try {
        const userRes = await fetch('/api/me');
        if (userRes.ok) {
            currentUser = await userRes.json();
            const boardsRes = await fetch('/api/boards');
            if (boardsRes.ok) {
                const myBoards = await boardsRes.json();
                const isOwner = myBoards.some(b => b.id === WHITEBOARD_ID);
                if (isOwner && ownerControls) {
                    ownerControls.style.display = 'block';
                }
            }
        }
    } catch (e) { console.error(e); }
}
checkOwnership();

if (blockBtn) {
    blockBtn.addEventListener('click', async () => {
        const username = blockInput ? blockInput.value : '';
        if (!username) return;
        try {
            const res = await fetch(`/api/boards/${WHITEBOARD_ID}/block`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username })
            });
            if (res.ok) { alert('User blocked'); blockInput.value = ''; }
            else { alert('Failed: ' + await res.text()); }
        } catch (e) { alert('Error blocking user'); }
    });
}

const clearBtn = document.getElementById('clearBtn');
if (clearBtn) {
    clearBtn.addEventListener('click', () => {
        // Ideally send clear event to server, but user asked for Eraser tool.
        // Local clear for now or implement clear endpoint later.
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    });
}


// Drawing Logic
if (canvas) {
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
}

function startDrawing(e) {
    if (currentTool === 'image') return; // Image handled by input

    isDrawing = true;
    startX = e.offsetX;
    startY = e.offsetY;
    currentPath = [];

    snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);

    ctx.beginPath();
    ctx.lineWidth = widthPicker ? widthPicker.value : 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = colorPicker ? colorPicker.value : '#000000';

    if (currentTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = (widthPicker ? widthPicker.value : 2) * 5;
    } else {
        ctx.globalCompositeOperation = 'source-over';
    }

    if (currentTool === 'text') {
        const text = prompt("Enter text:");
        if (text) {
            // Local preview
            ctx.fillStyle = colorPicker ? colorPicker.value : '#000000';
            ctx.font = `${(widthPicker ? widthPicker.value : 2) * 5}px Arial`;
            ctx.fillText(text, startX, startY);

            if (stompClient && stompClient.connected) {
                const stroke = {
                    whiteboardId: WHITEBOARD_ID,
                    userId: currentUser ? currentUser.id : null,
                    color: colorPicker ? colorPicker.value : '#000000',
                    width: parseInt(widthPicker ? widthPicker.value : 2),
                    type: 'text',
                    pathData: [{ x: startX, y: startY, text: text }]
                };
                stompClient.send(`/app/whiteboard/${WHITEBOARD_ID}/draw`, {}, JSON.stringify(stroke));
            }
        }
        isDrawing = false;
        ctx.globalCompositeOperation = 'source-over';
        return;
    }

    if (currentTool === 'pen' || currentTool === 'eraser') {
        ctx.moveTo(startX, startY);
        addPoint(e);
    }
}

function draw(e) {
    if (!isDrawing) return;

    if (currentTool === 'pen' || currentTool === 'eraser') {
        ctx.lineTo(e.offsetX, e.offsetY);
        ctx.stroke();
        addPoint(e);
    } else {
        ctx.putImageData(snapshot, 0, 0);
        ctx.beginPath();

        if (currentTool === 'line') {
            ctx.moveTo(startX, startY);
            ctx.lineTo(e.offsetX, e.offsetY);
            ctx.stroke();
        } else if (currentTool === 'rect') {
            const w = e.offsetX - startX;
            const h = e.offsetY - startY;
            ctx.strokeRect(startX, startY, w, h);
        } else if (currentTool === 'circle') {
            const r = Math.sqrt(Math.pow(e.offsetX - startX, 2) + Math.pow(e.offsetY - startY, 2));
            ctx.arc(startX, startY, r, 0, 2 * Math.PI);
            ctx.stroke();
        }
    }
}

function stopDrawing(e) {
    if (!isDrawing) return;
    isDrawing = false;
    ctx.closePath();
    ctx.globalCompositeOperation = 'source-over';

    // Shape tools
    if (currentTool !== 'pen' && currentTool !== 'eraser') {
        let pData = [];
        if (currentTool === 'line') {
            pData = [{ x: startX, y: startY }, { x: e.offsetX, y: e.offsetY }];
        } else if (currentTool === 'rect') {
            pData = [{ x: startX, y: startY, w: e.offsetX - startX, h: e.offsetY - startY }];
        } else if (currentTool === 'circle') {
            const r = Math.sqrt(Math.pow(e.offsetX - startX, 2) + Math.pow(e.offsetY - startY, 2));
            pData = [{ x: startX, y: startY, r: r }];
        }

        if (stompClient && stompClient.connected) {
            const stroke = {
                whiteboardId: WHITEBOARD_ID,
                userId: currentUser ? currentUser.id : null,
                color: colorPicker ? colorPicker.value : '#000000',
                width: parseInt(widthPicker ? widthPicker.value : 2),
                type: currentTool,
                pathData: pData
            };
            stompClient.send(`/app/whiteboard/${WHITEBOARD_ID}/draw`, {}, JSON.stringify(stroke));
        }
        return;
    }

    // Pen or Eraser
    if (stompClient && stompClient.connected) {
        const stroke = {
            whiteboardId: WHITEBOARD_ID,
            userId: currentUser ? currentUser.id : null,
            color: colorPicker ? colorPicker.value : '#000000',
            width: parseInt(widthPicker ? widthPicker.value : 2),
            type: currentTool,
            pathData: currentPath
        };
        stompClient.send(`/app/whiteboard/${WHITEBOARD_ID}/draw`, {}, JSON.stringify(stroke));
    }
}

function addPoint(e) {
    currentPath.push({
        x: e.offsetX,
        y: e.offsetY
    });
}

function redrawCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    allStrokes.forEach(drawRemoteStroke);
}

function drawRemoteStroke(stroke) {
    // Save current composite operation
    const prevComposite = ctx.globalCompositeOperation;

    ctx.beginPath();
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;

    if (stroke.type === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = stroke.width * 5;
    } else {
        ctx.globalCompositeOperation = 'source-over';
    }

    const data = stroke.pathData;
    if (!data || data.length === 0) {
        ctx.globalCompositeOperation = prevComposite;
        return;
    }

    if (!stroke.type || stroke.type === 'pen' || stroke.type === 'eraser') {
        ctx.moveTo(data[0].x, data[0].y);
        for (let i = 1; i < data.length; i++) {
            ctx.lineTo(data[i].x, data[i].y);
        }
        ctx.stroke();
    } else if (stroke.type === 'line') {
        ctx.moveTo(data[0].x, data[0].y);
        ctx.lineTo(data[1].x, data[1].y);
        ctx.stroke();
    } else if (stroke.type === 'rect') {
        ctx.strokeRect(data[0].x, data[0].y, data[0].w, data[0].h);
    } else if (stroke.type === 'circle') {
        ctx.arc(data[0].x, data[0].y, data[0].r, 0, 2 * Math.PI);
        ctx.stroke();
    } else if (stroke.type === 'text') {
        ctx.font = `${stroke.width * 5}px Arial`;
        ctx.fillText(data[0].text, data[0].x, data[0].y);
    } else if (stroke.type === 'image') {
        const img = new Image();
        img.onload = function () {
            ctx.drawImage(img, data[0].x, data[0].y, data[0].w, data[0].h);
        }
        img.src = data[0].data;
    }

    ctx.closePath();
    ctx.globalCompositeOperation = 'source-over'; // Reset
}

// Initialize
connect();
