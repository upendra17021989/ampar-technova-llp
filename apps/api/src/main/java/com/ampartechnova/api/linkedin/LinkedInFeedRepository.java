package com.ampartechnova.api.linkedin;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

interface LinkedInFeedRepository extends Repository<LinkedInFeed, Integer> {
    Optional<LinkedInFeed> findById(Integer id);

    @Modifying
    @Query("""
            UPDATE LinkedInFeed feed
            SET feed.posts = :posts, feed.revision = feed.revision + 1
            WHERE feed.id = 1 AND feed.revision = :revision
            """)
    int update(@Param("revision") long revision, @Param("posts") String posts);
}
