const express = require('express');
const router = express.Router();
const { body, query, param, validationResult } = require('express-validator');

// In-memory database (replace with actual database like MongoDB/PostgreSQL)
let books = [
  { id: 1, title: "The Great Gatsby", author: "F. Scott Fitzgerald", genre: "Fiction", price: 12.99, stock: 25, publishedYear: 1925, isbn: "978-0-7432-7356-5", createdAt: new Date(), updatedAt: new Date() },
  { id: 2, title: "To Kill a Mockingbird", author: "Harper Lee", genre: "Fiction", price: 14.50, stock: 18, publishedYear: 1960, isbn: "978-0-06-112008-4", createdAt: new Date(), updatedAt: new Date() },
  { id: 3, title: "1984", author: "George Orwell", genre: "Dystopian", price: 13.25, stock: 32, publishedYear: 1949, isbn: "978-0-452-28423-4", createdAt: new Date(), updatedAt: new Date() },
  { id: 4, title: "Pride and Prejudice", author: "Jane Austen", genre: "Romance", price: 11.75, stock: 22, publishedYear: 1813, isbn: "978-0-14-143951-8", createdAt: new Date(), updatedAt: new Date() },
  { id: 5, title: "The Catcher in the Rye", author: "J.D. Salinger", genre: "Fiction", price: 13.99, stock: 15, publishedYear: 1951, isbn: "978-0-316-76948-0", createdAt: new Date(), updatedAt: new Date() },
  { id: 6, title: "Harry Potter and the Philosopher's Stone", author: "J.K. Rowling", genre: "Fantasy", price: 16.99, stock: 45, publishedYear: 1997, isbn: "978-0-7475-3269-9", createdAt: new Date(), updatedAt: new Date() },
  { id: 7, title: "The Lord of the Rings", author: "J.R.R. Tolkien", genre: "Fantasy", price: 24.99, stock: 28, publishedYear: 1954, isbn: "978-0-544-00341-5", createdAt: new Date(), updatedAt: new Date() },
  { id: 8, title: "Dune", author: "Frank Herbert", genre: "Science Fiction", price: 18.50, stock: 20, publishedYear: 1965, isbn: "978-0-441-17271-9", createdAt: new Date(), updatedAt: new Date() }
];

let nextId = 9;

// Validation middleware
const validateBook = [
  body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Title must be between 1 and 200 characters'),
  body('author').trim().isLength({ min: 1, max: 100 }).withMessage('Author must be between 1 and 100 characters'),
  body('genre').trim().isLength({ min: 1, max: 50 }).withMessage('Genre must be between 1 and 50 characters'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('publishedYear').isInt({ min: 1000, max: new Date().getFullYear() }).withMessage('Published year must be valid'),
  body('isbn').trim().isLength({ min: 10, max: 17 }).withMessage('ISBN must be between 10 and 17 characters')
];

const validateQuery = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sortBy').optional().isIn(['title', 'author', 'genre', 'price', 'stock', 'publishedYear']).withMessage('Invalid sort field'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc'),
  query('search').optional().isLength({ max: 100 }).withMessage('Search term too long'),
  query('genre').optional().isLength({ max: 50 }).withMessage('Genre filter too long')
];

// Helper function to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// GET /api/books - Get all books with filtering, searching, sorting, and pagination
router.get('/', validateQuery, handleValidationErrors, (req, res) => {
  try {
    let filteredBooks = [...books];
    
    // Search functionality
    if (req.query.search) {
      const searchTerm = req.query.search.toLowerCase();
      filteredBooks = filteredBooks.filter(book =>
        book.title.toLowerCase().includes(searchTerm) ||
        book.author.toLowerCase().includes(searchTerm) ||
        book.isbn.toLowerCase().includes(searchTerm)
      );
    }
    
    // Genre filtering
    if (req.query.genre) {
      filteredBooks = filteredBooks.filter(book => 
        book.genre.toLowerCase() === req.query.genre.toLowerCase()
      );
    }
    
    // Price range filtering
    if (req.query.minPrice) {
      filteredBooks = filteredBooks.filter(book => book.price >= parseFloat(req.query.minPrice));
    }
    if (req.query.maxPrice) {
      filteredBooks = filteredBooks.filter(book => book.price <= parseFloat(req.query.maxPrice));
    }
    
    // Stock filtering
    if (req.query.inStock === 'true') {
      filteredBooks = filteredBooks.filter(book => book.stock > 0);
    }
    
    // Sorting
    const sortBy = req.query.sortBy || 'id';
    const sortOrder = req.query.sortOrder || 'asc';
    
    filteredBooks.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    
    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    
    const paginatedBooks = filteredBooks.slice(startIndex, endIndex);
    
    // Response metadata
    const totalBooks = filteredBooks.length;
    const totalPages = Math.ceil(totalBooks / limit);
    
    res.json({
      books: paginatedBooks,
      pagination: {
        currentPage: page,
        totalPages,
        totalBooks,
        hasNextPage: endIndex < totalBooks,
        hasPrevPage: page > 1
      },
      filters: {
        search: req.query.search || null,
        genre: req.query.genre || null,
        minPrice: req.query.minPrice || null,
        maxPrice: req.query.maxPrice || null,
        inStock: req.query.inStock || null
      }
    });
  } catch (error) {
    console.error('Error fetching books:', error);
    res.status(500).json({ error: 'Failed to fetch books' });
  }
});