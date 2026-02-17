package com.whiteboard.repository;

import com.whiteboard.model.Stroke;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StrokeRepository extends JpaRepository<Stroke, Long> {
    List<Stroke> findByWhiteboardId(UUID whiteboardId);

    // Find last stroke by user on this board
    Stroke findFirstByWhiteboardIdAndUserIdOrderByIdDesc(UUID whiteboardId, UUID userId);
}
