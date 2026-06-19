import { createServer } from "http";
import { Server } from "socket.io";
import { HashTable } from "./hash-table.js";

const host = "0.0.0.0";
const port = 3000;

const idParaUsername = new HashTable(10);
const usernameParaId = new HashTable(10);

const httpServer = createServer((req, res) => {
  res.writeHead(200);
  res.end("socket.io iniciado");
});

const io = new Server(httpServer, {
  cors: "*",
});

io.on("connection", (socket) => {
  console.log(`chegou o usuário com id ${socket.id}`);

  socket.on("registrar", (username) => {
    if (!username) return;
    idParaUsername.set(socket.id, username);
    usernameParaId.set(username, socket.id);
  });

  socket.on("mensagem", (message) => {
    const username = idParaUsername.get(socket.id);
    const [primeiro, ...resto] = message.split(" ");
    if (primeiro.startsWith("@")) {
      const destinatario = primeiro.slice(1);
      const idDestinatario = usernameParaId.get(destinatario);
      if (idDestinatario) {
        io.to(idDestinatario).emit(
          "mensagem",
          `[privado] ${username}: ${resto.join(" ")}`,
        );
      } else {
        socket.emit("mensagem", `usuário @${destinatario} não encontrado`);
      }
    } else {
      socket.broadcast.emit("mensagem", `${username}: ${message}`);
    }
  });

  socket.on("disconnect", () => {
    const username = idParaUsername.get(socket.id);
    idParaUsername.remove(socket.id);
    if (username) usernameParaId.remove(username);
  });
});

httpServer.listen(port, host, () =>
  console.log(`Servidor http rodando em http://${host}:${port}`),
);
