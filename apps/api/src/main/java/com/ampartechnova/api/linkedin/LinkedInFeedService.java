package com.ampartechnova.api.linkedin;

import com.ampartechnova.api.shared.InvalidRequestException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.HashSet;
import java.util.List;

@Service
class LinkedInFeedService {
    private final LinkedInFeedRepository repository;
    private final ObjectMapper mapper;

    LinkedInFeedService(LinkedInFeedRepository repository, ObjectMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    Feed get() {
        LinkedInFeed feed = repository.findById(1)
                .orElseThrow(() -> new IllegalStateException("LinkedIn feed migration has not run."));
        List<Post> posts = mapper.readValue(feed.posts(), new TypeReference<List<Post>>() {});
        return new Feed(feed.revision(), posts);
    }

    @Transactional
    public Feed save(Feed feed) {
        var urns = new HashSet<String>();
        for (Post post : feed.posts()) {
            if (!urns.add(post.urn())) {
                throw new InvalidRequestException("Each LinkedIn post can appear only once.");
            }
        }
        if (repository.update(feed.revision(), mapper.writeValueAsString(feed.posts())) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The LinkedIn feed was changed by another administrator.");
        }
        return new Feed(feed.revision() + 1, feed.posts());
    }

    record Feed(@NotNull @PositiveOrZero Long revision, @NotNull @Size(max = 50) List<@NotNull @Valid Post> posts) {
    }

    record Post(
            @NotBlank @Pattern(regexp = "urn:li:(share|ugcPost|activity):[0-9]{1,20}") String urn,
            @NotBlank @Size(max = 120) String title,
            @NotNull @Min(200) @Max(1600) Integer height,
            @NotNull Boolean collapsed,
            @NotNull Boolean visible
    ) {
    }
}
