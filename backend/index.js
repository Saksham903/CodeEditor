import { Socket } from 'dgram';
import express from 'express';
import http from 'http';
import path from 'path';
import {Server} from 'socket.io';
const app=express();


const server=http.createServer(app);

const rooms = new Map(); // roomId -> Map<socket.id, userName>
const roomCodes = new Map(); // roomId -> latest code

const io=new Server(server,{
    cors:{
        origin:"*",
     },
})

io.on("connection",(socket)=>{
    console.log("User connected ",socket.id);
    
    let currentRoom=null;
    let currentUser=null;

    socket.on("join",({roomId,userName})=>{
        // Leave previous room if any
        if(currentRoom && rooms.has(currentRoom)){
            rooms.get(currentRoom).delete(socket.id);
            io.to(currentRoom).emit("userJoined",Array.from(rooms.get(currentRoom).values()));
        }
        currentRoom=roomId;
        currentUser =userName;

        socket.join(roomId);

        if(!rooms.has(roomId)){

            rooms.set(roomId,new Map());
        }
        rooms.get(roomId).set(socket.id,userName);

        io.to(roomId).emit("userJoined",Array.from(rooms.get(roomId).values()));

        // Send latest code to the newly joined user
        if (roomCodes.has(roomId)) {
            socket.emit("codeUpdate", roomCodes.get(roomId));
        }
        console.log("User Joined with the room id ",roomId)


    })
    socket.on("codeChange",({roomId,code})=>{
        // Update latest code for the room
        roomCodes.set(roomId, code);
        socket.to(roomId).emit("codeUpdate", code);
    });
    socket.on("leaveRoom",()=>{
        if(currentRoom && rooms.has(currentRoom)){
            rooms.get(currentRoom).delete(socket.id);
            io.to(currentRoom).emit("userJoined",Array.from(rooms.get(currentRoom).values()));
            socket.leave(currentRoom);
            currentRoom=null;
            currentUser=null;
        }
    })

    socket.on("typing",({roomId,userName})=>{
        socket.to(roomId).emit("typing",userName);
    })

    socket.on("languageChange",({roomId,language})=>{
        io.to(roomId).emit("languageUpdate",language);
    })


    socket.on("disconnect",()=>{
        if(currentRoom && rooms.has(currentRoom)){
            rooms.get(currentRoom).delete(socket.id);
            io.to(currentRoom).emit("userJoined",Array.from(rooms.get(currentRoom).values()));
        }
        console.log("User disconnected")
    });
})

const PORT=process.env.PORT || 3000;

const __dirname=path.resolve();

app.use(express.static(path.join(__dirname,"/frontend/dist")))


// ...existing code...
app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, "frontend", "dist", "index.html"));
});
// ...existing code...

server.listen(PORT,()=>{
    console.log(`Server is working on the 5000 `)
})
