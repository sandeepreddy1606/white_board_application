package com.whiteboard.controller;

import com.whiteboard.model.User;
import com.whiteboard.model.Whiteboard;
import com.whiteboard.service.WhiteboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Controller
public class BoardController {

    @Autowired
    private WhiteboardService whiteboardService;

    // API to create a new board
    @PostMapping("/api/boards")
    public ResponseEntity<?> createBoard(@RequestBody Map<String, String> payload, @AuthenticationPrincipal User user) {
        String name = payload.get("name");
        Whiteboard wb = whiteboardService.createWhiteboard(name, user);
        return ResponseEntity.ok(wb);
    }

    // API to list my boards
    @GetMapping("/api/boards")
    public ResponseEntity<List<Whiteboard>> getMyBoards(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(whiteboardService.getMyWhiteboards(user));
    }

    // API to block a user
    @PostMapping("/api/boards/{id}/block")
    public ResponseEntity<?> blockUser(@PathVariable UUID id, @RequestBody Map<String, String> payload,
            @AuthenticationPrincipal User user) {
        Whiteboard wb = whiteboardService.getWhiteboard(id);
        if (wb == null)
            return ResponseEntity.notFound().build();

        if (!wb.getOwner().getId().equals(user.getId())) {
            return ResponseEntity.status(403).body("Only owner can block users");
        }

        String usernameToBlock = payload.get("username");
        whiteboardService.blockUser(id, usernameToBlock);
        return ResponseEntity.ok("User blocked");
    }

    // Serve the board page
    @GetMapping("/board/{id}")
    public String getBoardPage(@PathVariable UUID id, @AuthenticationPrincipal User user) {
        if (whiteboardService.isUserBlocked(id, user.getId())) {
            return "redirect:/dashboard.html?error=blocked";
        }
        return "forward:/board.html";
    }
}
