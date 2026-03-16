const express = require("express");
const mongoose = require("mongoose");
const amqp = require("amqplib");

const app = express();
const port = 3002;

app.use(express.json()); // ✅ parse JSON bodies

mongoose
  .connect("mongodb://mongo:27017/users")
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("Error connecting to MongoDB", err));

const taskSchema = new mongoose.Schema({
  title: String,
  description: String,
  userId: String,
  createdAt: { type: Date, default: Date.now },
});

const Task = mongoose.model("Task", taskSchema);

//Rabbit MQ connection
async function connectRabbitMQWithRetries(retries = 5, delay = 3000) {
  while (retries) {
    try {
      connection = await amqp.connect("amqp://rabbitmq");
      channel = await connection.createChannel();
      await channel.assertQueue("task_queue");
      console.log("Connected to RabbitMQ");
      return;
    } catch (err) {
      console.error("Error connecting to RabbitMQ", err);
      retries -= 1;
      console.log(
        `Retrying in ${delay / 1000} seconds... (${retries} retries left)`,
      );
      await new Promise((res) => setTimeout(res, delay));
    }
  }
}
app.get("/tasks", async (req, res) => {
  const tasks = await Task.find();
  res.json(tasks);
});

app.post("/tasks", async (req, res) => {
  const { title, description, userId } = req.body;

  try {
    const task = new Task({ title, description, userId });
    await task.save();

    if (!channel) {
      return res
        .status(500)
        .json({ error: "RabbitMQ channel is not available" });
    }

    const message = { taskId: task._id, userId, title };

    channel.sendToQueue(
      "task_queue",
      Buffer.from(JSON.stringify(message)),
      { persistent: true }, // optional but common
    );

    return res.status(201).json(task);
  } catch (err) {
    console.error("Error creating task", err);
    return res.status(500).json({ error: err.message }); // better for debugging
  }
});

app.listen(port, () => {
  console.log(`Task service listening on port ${port}`);
  connectRabbitMQWithRetries();
});
