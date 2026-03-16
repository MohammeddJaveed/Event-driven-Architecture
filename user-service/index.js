const express = require("express");
const mongoose = require("mongoose");

const app = express();
const port = 3001;

app.use(express.json()); // ✅ parse JSON bodies

mongoose
  .connect("mongodb://mongo:27017/users")
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("Error connecting to MongoDB", err));

const userschema = new mongoose.Schema({
  name: String,
  email: String,
});

const User = mongoose.model("User", userschema);

app.get("/users", async (req, res) => {
  const users = await User.find();
  res.json(users);
});

app.post("/users", async (req, res) => {
  const { name, email } = req.body;

  try {
    const user = new User({ name, email });
    await user.save();
    res.status(201).json(user);
  } catch (err) {
    console.error("Error creating user", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/", (req, res) => res.send("Hello World!"));

app.listen(port, () => console.log(`User servicelistening on port ${port}`));
