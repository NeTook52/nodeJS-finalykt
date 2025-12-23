const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const NOTES_FILE = path.join(__dirname, 'notes.json');

// Middleware для парсинга JSON
app.use(express.json());

// Функция для чтения заметок из файла
function readNotes() {
    try {
        if (fs.existsSync(NOTES_FILE)) {
            const data = fs.readFileSync(NOTES_FILE, 'utf8');
            return JSON.parse(data);
        }
        return [];
    } catch (error) {
        return [];
    }
}

// Функция для записи заметок в файл
function writeNotes(notes) {
    try {
        fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2), 'utf8');
        return true;
    } catch (error) {
        return false;
    }
}

// GET /notes - получить все заметки
app.get('/notes', (req, res) => {
    const notes = readNotes();
    if (notes.length === 0) {
        return res.status(404).json({ error: 'Заметки не найдены' });
    }
    res.status(200).json(notes);
});

// GET /note/:id - получить заметку по id
app.get('/note/:id', (req, res) => {
    const notes = readNotes();
    const id = parseInt(req.params.id);
    const note = notes.find(n => n.id === id);
    
    if (!note) {
        return res.status(404).json({ error: 'Заметка не найдена' });
    }
    res.status(200).json(note);
});

// GET /note/read/:title - получить заметку по названию
app.get('/note/read/:title', (req, res) => {
    const notes = readNotes();
    const title = decodeURIComponent(req.params.title);
    const note = notes.find(n => n.title === title);
    
    if (!note) {
        return res.status(404).json({ error: 'Заметка не найдена' });
    }
    res.status(200).json(note);
});

// POST /note/ - создать новую заметку
app.post('/note/', (req, res) => {
    const notes = readNotes();
    const { title, content } = req.body;
    
    if (!title || !content) {
        return res.status(409).json({ error: 'Необходимо указать title и content' });
    }
    
    // Проверка на дубликат по title
    const existingNote = notes.find(n => n.title === title);
    if (existingNote) {
        return res.status(409).json({ error: 'Заметка с таким названием уже существует' });
    }
    
    // Генерация id
    let newId = 1;
    if (notes.length > 0) {
        const maxId = Math.max(...notes.map(n => n.id));
        newId = maxId + 1;
    }
    
    const now = new Date().toISOString();
    const newNote = {
        id: newId,
        title: title,
        content: content,
        created: now,
        changed: now
    };
    
    notes.push(newNote);
    
    if (writeNotes(notes)) {
        res.status(201).json(newNote);
    } else {
        res.status(409).json({ error: 'Ошибка при сохранении заметки' });
    }
});

// DELETE /note/:id - удалить заметку по id
app.delete('/note/:id', (req, res) => {
    const notes = readNotes();
    const id = parseInt(req.params.id);
    const noteIndex = notes.findIndex(n => n.id === id);
    
    if (noteIndex === -1) {
        return res.status(409).json({ error: 'Заметка не найдена' });
    }
    
    notes.splice(noteIndex, 1);
    
    if (writeNotes(notes)) {
        res.status(204).send();
    } else {
        res.status(409).json({ error: 'Ошибка при удалении заметки' });
    }
});

// PUT /note/:id - изменить заметку по id
app.put('/note/:id', (req, res) => {
    const notes = readNotes();
    const id = parseInt(req.params.id);
    const noteIndex = notes.findIndex(n => n.id === id);
    
    if (noteIndex === -1) {
        return res.status(409).json({ error: 'Заметка не найдена' });
    }
    
    const { title, content } = req.body;
    
    if (!title || !content) {
        return res.status(409).json({ error: 'Необходимо указать title и content' });
    }
    
    // Проверка на дубликат по title (если title изменился)
    if (notes[noteIndex].title !== title) {
        const existingNote = notes.find(n => n.title === title && n.id !== id);
        if (existingNote) {
            return res.status(409).json({ error: 'Заметка с таким названием уже существует' });
        }
    }
    
    // Обновление заметки
    notes[noteIndex].title = title;
    notes[noteIndex].content = content;
    notes[noteIndex].changed = new Date().toISOString();
    
    if (writeNotes(notes)) {
        res.status(204).send();
    } else {
        res.status(409).json({ error: 'Ошибка при обновлении заметки' });
    }
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
});

