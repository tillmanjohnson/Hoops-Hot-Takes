export const TOPICS = ["General", "NBA", "College", "High School", "Fantasy"];

export function validatePost(data) {
    if (typeof data.title !== "string" || data.title.trim() === "") {
        return "Title is required";
    }
    if (typeof data.body !== "string" || data.body.trim() === "") {
        return "Body is required";
    }
    if (!TOPICS.includes(data.topic)) {
        return "Topic must be one of: " + TOPICS.join(", ");
    }
    return null;
}

export function validateReply(data) {
    if (typeof data.body !== "string" || data.body.trim() === "") {
        return "Reply cannot be empty";
    }
    return null;
}