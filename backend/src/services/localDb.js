const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../data');
const DB_FILE = path.join(DB_PATH, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(DB_PATH, { recursive: true });
}

// Initialize DB if not exists
if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({
        users: [],
        clients: [],
        templates: [],
        messages: [],
        calls: []
    }, null, 2));
}

class LocalDb {
    constructor() {
        this.dbPath = DB_FILE;
    }

    read() {
        try {
            const data = fs.readFileSync(this.dbPath, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            console.error('Error reading local DB:', error);
            return { users: [], clients: [], templates: [], messages: [], calls: [] };
        }
    }

    write(data) {
        try {
            fs.writeFileSync(this.dbPath, JSON.stringify(data, null, 2));
            return true;
        } catch (error) {
            console.error('Error writing local DB:', error);
            return false;
        }
    }

    // Generic collection helpers

    getCollection(name) {
        const db = this.read();
        return db[name] || [];
    }

    saveCollection(name, items) {
        const db = this.read();
        db[name] = items;
        this.write(db);
    }

    insert(collection, item) {
        const items = this.getCollection(collection);
        items.push(item);
        this.saveCollection(collection, items);
        return item;
    }

    update(collection, id, updates) {
        const items = this.getCollection(collection);
        const index = items.findIndex(i => i.id === id);
        if (index === -1) return null;

        items[index] = { ...items[index], ...updates };
        this.saveCollection(collection, items);
        return items[index];
    }

    delete(collection, id) {
        const items = this.getCollection(collection);
        const filtered = items.filter(i => i.id !== id);
        this.saveCollection(collection, filtered);
        return items.length !== filtered.length;
    }

    findOne(collection, query) {
        const items = this.getCollection(collection);
        return items.find(item => Object.keys(query).every(key => item[key] === query[key]));
    }

    find(collection, query) {
        const items = this.getCollection(collection);
        return items.filter(item => Object.keys(query).every(key => item[key] === query[key]));
    }
}

module.exports = new LocalDb();
