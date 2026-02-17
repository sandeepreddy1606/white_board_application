package com.whiteboard.service;

import com.whiteboard.model.Stroke;
import com.whiteboard.repository.StrokeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class WhiteboardService {

    @Autowired
    private StrokeRepository strokeRepository;

    @Autowired
    private com.whiteboard.repository.WhiteboardRepository whiteboardRepository;

    @Autowired
    private com.whiteboard.repository.UserRepository userRepository;

    @Transactional
    public Stroke saveStroke(Stroke stroke) {
        return strokeRepository.save(stroke);
    }

    @Transactional(readOnly = true)
    public List<Stroke> getHistory(UUID whiteboardId) {
        return strokeRepository.findByWhiteboardId(whiteboardId);
    }

    @Transactional
    public com.whiteboard.model.Whiteboard createWhiteboard(String name, com.whiteboard.model.User owner) {
        com.whiteboard.model.Whiteboard wb = new com.whiteboard.model.Whiteboard();
        wb.setName(name);
        wb.setOwner(owner);
        return whiteboardRepository.save(wb);
    }

    @Transactional(readOnly = true)
    public List<com.whiteboard.model.Whiteboard> getMyWhiteboards(com.whiteboard.model.User user) {
        return whiteboardRepository.findByOwner(user);
    }

    @Transactional
    public com.whiteboard.model.Whiteboard getWhiteboard(UUID id) {
        return whiteboardRepository.findById(id).orElse(null);
    }

    @Transactional
    public void blockUser(UUID whiteboardId, String usernameToBlock) {
        com.whiteboard.model.Whiteboard wb = whiteboardRepository.findById(whiteboardId).orElseThrow();
        com.whiteboard.model.User userToBlock = userRepository.findByUsername(usernameToBlock);
        if (userToBlock != null) {
            wb.getBlockedUsers().add(userToBlock);
            whiteboardRepository.save(wb);
        }
    }

    @Transactional(readOnly = true)
    public boolean isUserBlocked(UUID whiteboardId, UUID userId) {
        com.whiteboard.model.Whiteboard wb = whiteboardRepository.findById(whiteboardId).orElse(null);
        if (wb == null)
            return false;
        return wb.getBlockedUsers().stream().anyMatch(u -> u.getId().equals(userId));
    }

    @Transactional
    public Long undoLastStroke(UUID whiteboardId, UUID userId) {
        com.whiteboard.model.Stroke lastStroke = strokeRepository
                .findFirstByWhiteboardIdAndUserIdOrderByIdDesc(whiteboardId, userId);
        if (lastStroke != null) {
            strokeRepository.delete(lastStroke);
            return lastStroke.getId();
        }
        return null; // Nothing to undo
    }

    @Transactional(readOnly = true)
    public boolean isUserBlocked(UUID whiteboardId, String username) {
        com.whiteboard.model.User user = userRepository.findByUsername(username);
        if (user == null)
            return false;
        return isUserBlocked(whiteboardId, user.getId());
    }

    @Transactional
    public Long undoLastStroke(UUID whiteboardId, String username) {
        com.whiteboard.model.User user = userRepository.findByUsername(username);
        if (user == null)
            return null;
        return undoLastStroke(whiteboardId, user.getId());
    }
}
