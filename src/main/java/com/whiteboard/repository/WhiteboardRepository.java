package com.whiteboard.repository;

import com.whiteboard.model.User;
import com.whiteboard.model.Whiteboard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface WhiteboardRepository extends JpaRepository<Whiteboard, UUID> {
    java.util.List<Whiteboard> findByOwner(User owner);
}
