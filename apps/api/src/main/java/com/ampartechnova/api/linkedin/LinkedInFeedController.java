package com.ampartechnova.api.linkedin;

import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
class LinkedInFeedController {
    private final LinkedInFeedService service;

    LinkedInFeedController(LinkedInFeedService service) {
        this.service = service;
    }

    @GetMapping("/api/linkedin-posts")
    ResponseEntity<List<LinkedInFeedService.Post>> published() {
        var posts = service.get().posts().stream().filter(LinkedInFeedService.Post::visible).toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(posts);
    }

    @GetMapping("/api/admin/linkedin-posts")
    ResponseEntity<LinkedInFeedService.Feed> adminFeed() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.get());
    }

    @PutMapping("/api/admin/linkedin-posts")
    ResponseEntity<LinkedInFeedService.Feed> update(@Valid @RequestBody LinkedInFeedService.Feed feed) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.save(feed));
    }
}
