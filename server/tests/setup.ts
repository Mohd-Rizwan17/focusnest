import mongoose from "mongoose";

// Indexes tests ke helper se banate hain (TTL index ke bina), isliye auto index band
mongoose.set("autoIndex", false);
