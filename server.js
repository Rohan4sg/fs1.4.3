const express = require("express");
const { createClient } = require("redis");

const app = express();
app.use(express.json());

const redisClient = createClient();

redisClient.connect().catch(() => {
    console.log("Redis not available, running without Redis");
});

const seats = {
    A1: "available",
    A2: "available",
    A3: "available"
};

app.get("/book/:seatId", async (req, res) => {
    const seatId = req.params.seatId;
    const lockKey = `lock:${seatId}`;

    const lock = await redisClient.set(lockKey, "locked", {
        NX: true,
        EX: 10
    });

    if (!lock) {
        return res.json({ message: "Seat is currently locked" });
    }

    if (seats[seatId] === "booked") {
        await redisClient.del(lockKey);
        return res.json({ message: "Seat already booked" });
    }

    await new Promise(resolve => setTimeout(resolve, 2000));

    seats[seatId] = "booked";

    await redisClient.del(lockKey);

    res.json({ message: `Seat ${seatId} booked successfully` });
});

app.get("/seats", (req, res) => {
    res.json(seats);
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
    console.log("Check seats: http://localhost:3000/seats");
    console.log("Book seat A1: http://localhost:3000/book/A1");
    console.log("Book seat A1: http://localhost:3000/book/A2");
    console.log("Book seat A1: http://localhost:3000/book/A3");
});