package com.ampartechnova.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:linkedin_feed_test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE"
})
@AutoConfigureMockMvc
@Sql(statements = "DROP TABLE linkedin_feed")
@Sql("/db/migration/V6__linkedin_feed.sql")
class LinkedInFeedApiIntegrationTests {
    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper mapper;

    @Test
    void securesEditsAndPublishesOnlyVisiblePostsInSavedOrder() throws Exception {
        mvc.perform(get("/api/linkedin-posts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].urn").value("urn:li:share:7532077493080649728"))
                .andExpect(jsonPath("$.length()").value(3));
        mvc.perform(get("/api/admin/linkedin-posts")).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/admin/linkedin-posts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"revision\":0,\"posts\":[]}"))
                .andExpect(status().isUnauthorized());

        var login = mvc.perform(post("/api/admin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"test-admin-password\"}"))
                .andExpect(status().isOk()).andReturn();
        String auth = "Bearer " + mapper.readTree(login.getResponse().getContentAsString()).get("token").asText();
        mvc.perform(get("/api/admin/linkedin-posts").header("Authorization", auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revision").value(0));

        String changes = """
                {"revision":0,"posts":[
                    {"urn":"urn:li:activity:123","title":"New update","height":620,"collapsed":true,"visible":true},
                    {"urn":"urn:li:share:7532077493080649728","title":"First update","height":668,"collapsed":true,"visible":false},
                    {"urn":"urn:li:share:7515705708143730688","title":"Third update","height":668,"collapsed":true,"visible":true}
                ]}
                """;
        mvc.perform(put("/api/admin/linkedin-posts").header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON).content(changes.replace("urn:li:activity:123", "https://example.com")))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/admin/linkedin-posts").header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON).content(changes))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revision").value(1));
        mvc.perform(put("/api/admin/linkedin-posts").header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON).content(changes))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/linkedin-posts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].urn").value("urn:li:activity:123"))
                .andExpect(jsonPath("$[1].urn").value("urn:li:share:7515705708143730688"));
        mvc.perform(get("/api/admin/linkedin-posts").header("Authorization", auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.posts[1].visible").value(false));

        mvc.perform(put("/api/admin/linkedin-posts").header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"revision\":1,\"posts\":[]}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/linkedin-posts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }
}
