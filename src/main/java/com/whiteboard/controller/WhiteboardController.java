package com.whiteboard.controller;

import com.whiteboard.model.Stroke;
import com.whiteboard.service.WhiteboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.annotation.SubscribeMapping;
import org.springframework.stereotype.Controller;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Controller
public class WhiteboardController {

    @Autowired
    private WhiteboardService whiteboardService;

    @MessageMapping("/whiteboard/{whiteboardId}/draw")
    @SendTo("/topic/whiteboard/{whiteboardId}")
    public Stroke handleDraw(@DestinationVariable UUID whiteboardId, Stroke stroke, java.security.Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Unauthorized");
        }

        if (whiteboardService.isUserBlocked(whiteboardId, principal.getName())) {
            throw new RuntimeException("User is blocked");
        }

        // Ensure the stroke is associated with the correct whiteboard
        stroke.setWhiteboardId(whiteboardId);
        // stroke.setUserId(user.getId()); // ideally we set user ID from principal here
        // too to prevent spoofing

        // Save to database
        Stroke savedStroke = whiteboardService.saveStroke(stroke);

        return savedStroke;
    }

    @SubscribeMapping("/whiteboard/{whiteboardId}/history")
    public List<Stroke> getHistory(@DestinationVariable UUID whiteboardId) {
        return whiteboardService.getHistory(whiteboardId);
    }

    @MessageMapping("/whiteboard/{whiteboardId}/undo")
    @SendTo("/topic/whiteboard/{whiteboardId}/undo")
    public Map<String, Object> handleUndo(@DestinationVariable UUID whiteboardId, java.security.Principal principal) {
        if (principal == null)
            throw new RuntimeException("Unauthorized");

        Long undoStrokeId = whiteboardService.undoLastStroke(whiteboardId, principal.getName());

        if (undoStrokeId != null) {
            return Map.of("undoStrokeId", undoStrokeId);
        }
        return Collections.emptyMap();
    }
}
