package com.ampartechnova.api.linkedin;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "linkedin_feed")
class LinkedInFeed {
    @Id
    private Integer id;

    @Column(nullable = false)
    private long revision;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String posts;

    protected LinkedInFeed() {
    }

    long revision() {
        return revision;
    }

    String posts() {
        return posts;
    }
}
