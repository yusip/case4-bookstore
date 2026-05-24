const express = require('express');
const path = require('path');
const app = express();
const PORT = 3001; // Порт 3001, чтобы не было конфликтов с блогом

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// База данных в памяти
const books = [
    { id: 1, title: "Мастер и Маргарита", author: "Михаил Булгаков", category: "Классика", year: 1967, price: 500, status: "Доступна" },
    { id: 2, title: "1984", author: "Джордж Оруэлл", category: "Антиутопия", year: 1949, price: 400, status: "Доступна" },
    { id: 3, title: "Преступление и наказание", author: "Фёдор Достоевский", category: "Классика", year: 1866, price: 450, status: "В аренде" }
];

const orders = [];

// 1. Получить книги с фильтрами
app.get('/api/books', (req, res) => {
    let { category, author, year } = req.query;
    let filtered = [...books];

    if (category) filtered = filtered.filter(b => b.category.toLowerCase().includes(category.toLowerCase()));
    if (author) filtered = filtered.filter(b => b.author.toLowerCase().includes(author.toLowerCase()));
    if (year) filtered = filtered.filter(b => b.year == year);

    res.json(filtered);
});

// 2. Покупка или Аренда книги
app.post('/api/orders', (req, res) => {
    const { bookId, user, type, duration } = req.body;
    const book = books.find(b => b.id === parseInt(bookId));

    if (!book) return res.status(404).json({ error: "Книга не найдена" });
    if (book.status !== "Доступна" && type === 'rent') return res.status(400).json({ error: "Книга уже занята" });

    let endDate = null;
    if (type === 'rent') {
        book.status = "В аренде";
        const now = new Date();
        if (duration === '2 weeks') now.setDate(now.getDate() + 14);
        else if (duration === '1 month') now.setMonth(now.getMonth() + 1);
        else if (duration === '3 months') now.setMonth(now.getMonth() + 3);
        endDate = now.toISOString().split('T')[0];
    }

    const newOrder = { id: orders.length + 1, bookTitle: book.title, user, type, duration, endDate, notified: false };
    orders.push(newOrder);
    res.json({ success: true, order: newOrder });
});

// 3. Админка: Добавление новой книги
app.post('/api/admin/books', (req, res) => {
    const { title, author, category, year, price } = req.body;
    const newBook = { id: books.length + 1, title, author, category, year: parseInt(year), price: parseInt(price), status: "Доступна" };
    books.push(newBook);
    res.json(books);
});

// 4. Админка: Проверка окончания аренды
app.get('/api/admin/check-rentals', (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    let notificationsSent = [];

    orders.forEach(order => {
        if (order.type === 'rent' && order.endDate <= today && !order.notified) {
            order.notified = true;
            notificationsSent.push(`Напоминание для ${order.user}: Срок аренды книги "${order.bookTitle}" истек!`);
        }
    });

    res.json({ message: "Проверка завершена", sent: notificationsSent });
});

app.listen(PORT, () => console.log(`Магазин запущен на http://localhost:${PORT}`));
