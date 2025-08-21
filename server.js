const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

// === CONFIGURACIÓN ===
const app = express();
const PORT = 3000; // http://localhost:3000
const MONGO_URI = "mongodb://127.0.0.1:27017/cinestar"; 

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// === CONEXIÓN A MONGO ===
mongoose.connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});
const db = mongoose.connection;
db.on("error", console.error.bind(console, "Error de conexión:"));
db.once("open", () => console.log("✅ Conectado a MongoDB"));

// === MODELO DE RESERVA ===
const reservaSchema = new mongoose.Schema({
    pelicula: { type: String, required: true },
    fecha: { type: Date, required: true },
    horario: { type: String, required: true }, // "20:00"
    asiento: { type: String, required: true }, // "A-5"
    creado_en: { type: Date, default: Date.now },
});

// Índice único para evitar duplicados
reservaSchema.index({ pelicula: 1, fecha: 1, horario: 1, asiento: 1 }, { unique: true });

const Reserva = mongoose.model("Reserva", reservaSchema);

// === RUTAS ===

// Reservar asiento
app.post("/api/reservas", async (req, res) => {
    try {
        const { pelicula, fecha, horario, asiento } = req.body;

        if (!pelicula || !fecha || !horario || !asiento) {
            return res.status(400).json({ error: "Faltan datos" });
        }

        const reserva = new Reserva({ pelicula, fecha, horario, asiento });
        await reserva.save();
        res.status(201).json({ mensaje: "Reserva exitosa", reserva });
    } catch (err) {
        if (err.code === 11000) {
            res.status(409).json({ error: "Asiento ya reservado" });
        } else {
            console.error(err);
            res.status(500).json({ error: "Error en el servidor" });
        }
    }
});

// Consultar asientos reservados de una función
app.get("/api/reservas", async (req, res) => {
    const { pelicula, fecha, horario } = req.query;

    if (!pelicula || !fecha || !horario) {
        return res.status(400).json({ error: "Faltan parámetros de búsqueda" });
    }

    // Buscar solo por la fecha (ignorando la hora)
    const fechaInicio = new Date(fecha);
    fechaInicio.setHours(0, 0, 0, 0);
    const fechaFin = new Date(fecha);
    fechaFin.setHours(23, 59, 59, 999);

    const reservas = await Reserva.find({
        pelicula,
        horario,
        fecha: { $gte: fechaInicio, $lte: fechaFin }
    });
    res.json(reservas);
});

// === INICIAR SERVIDOR ===
app.listen(PORT, () => {
    console.log(`🚀 Servidor escuchando en http://localhost:${PORT}`);
});
