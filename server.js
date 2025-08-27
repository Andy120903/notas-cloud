const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const app = express();
const PORT = 3000;

app.use(bodyParser.json());

// Orden de prioridades
const prioridadOrden = {
    "MEGA URGENTE": 1,
    "EMERGENCIA": 2,
    "MUY URGENTE": 3,
    "URGENTE": 4,
    "NO LO HAGAS HASTA QUE SEA URGENTE": 5
};

// Función para leer JSON
function leerNotas() {
    const data = fs.readFileSync('notas.json', 'utf8');
    return JSON.parse(data);
}

// Función para guardar JSON
function guardarNotas(notas) {
    fs.writeFileSync('notas.json', JSON.stringify(notas, null, 2));
}
app.get('/', (req, res) => {
    res.send("Servidor funcionando correctamente");
});
app.get('/notas', (req, res) => {
    let notas = leerNotas();
    notas.sort((a, b) => prioridadOrden[a.tipo] - prioridadOrden[b.tipo]);
    res.json(notas);
});

app.post('/notas', (req, res) => {
    try {
        // Evita error si req.body está vacío
        const { tipo, descripcion, estado } = req.body || {};
        
        // Validación básica
        if (!tipo || !descripcion) {
            return res.status(400).json({ error: "Debes enviar tipo y descripcion" });
        }
        if (!prioridadOrden[tipo]) {
            return res.status(400).json({ error: "Tipo de nota inválido" });
        }

        // Leer notas existentes
        let notas = leerNotas();

        // Crear nueva nota
        const nuevaNota = {
            id: notas.length ? notas[notas.length - 1].id + 1 : 1,
            tipo,
            descripcion,
            estado: estado || "pendiente",
            fecha_creacion: new Date().toISOString()
        };

        notas.push(nuevaNota);
        guardarNotas(notas);

        res.json(nuevaNota);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al procesar la nota" });
    }
});


app.put('/notas/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { tipo, estado } = req.body || {}; // <- evita error si req.body es undefined

        if (!tipo && !estado) {
            return res.status(400).json({ error: "Debes enviar tipo o estado" });
        }
        if (tipo && !prioridadOrden[tipo]) {
            return res.status(400).json({ error: "Tipo inválido" });
        }

        let notas = leerNotas();
        let nota = notas.find(n => n.id === id);
        if (!nota) return res.status(404).json({ error: "Nota no encontrada" });

        if (tipo) nota.tipo = tipo;
        if (estado) nota.estado = estado;
        nota.fecha_creacion = new Date().toISOString();

        guardarNotas(notas);
        res.json(nota);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al actualizar la nota" });
    }
});


app.delete('/notas/:id', (req, res) => {
    const id = parseInt(req.params.id);
    let notas = leerNotas();
    let nota = notas.find(n => n.id === id);
    if (!nota) return res.status(404).json({ error: "Nota no encontrada" });

    const fechaCreacion = new Date(nota.fecha_creacion);
    const ahora = new Date();
    const diffHoras = (ahora - fechaCreacion) / 1000 / 3600;

    if (diffHoras < 24) return res.status(400).json({ error: "La nota no ha vencido" });

    notas = notas.filter(n => n.id !== id);
    guardarNotas(notas);
    res.json({ mensaje: "Nota eliminada" });
});

app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
});