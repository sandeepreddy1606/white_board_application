package com.whiteboard.model;

import io.hypersistence.utils.hibernate.type.json.JsonType;
import jakarta.persistence.*;
import org.hibernate.annotations.Type;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "strokes")
public class Stroke {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "whiteboard_id")
    private UUID whiteboardId;

    @Column(name = "user_id")
    private UUID userId;

    private String color;

    private int width;

    private String type; // pen, line, rect, circle, text, image

    @Type(JsonType.class)
    @Column(columnDefinition = "jsonb")
    private List<Map<String, Object>> pathData; // List of {x, y} points

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public UUID getWhiteboardId() {
        return whiteboardId;
    }

    public void setWhiteboardId(UUID whiteboardId) {
        this.whiteboardId = whiteboardId;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public int getWidth() {
        return width;
    }

    public void setWidth(int width) {
        this.width = width;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public List<Map<String, Object>> getPathData() {
        return pathData;
    }

    public void setPathData(List<Map<String, Object>> pathData) {
        this.pathData = pathData;
    }
}
