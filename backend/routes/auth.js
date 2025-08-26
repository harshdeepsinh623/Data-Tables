// GET /api/books/stats - Get book statistics
router.get('/stats', (req, res) => {
    try {
      const totalBooks = books.length;
      const totalValue = books.reduce((sum, book) => sum + (book.price * book.stock), 0);
      const averagePrice = books.reduce((sum, book) => sum + book.price, 0) / totalBooks;
      const lowStockBooks = books.filter(book => book.stock < 10).length;
      
      const genreStats = books.reduce((acc, book) => {
        acc[book.genre] = (acc[book.genre] || 0) + 1;
        return acc;
      }, {});
      
      res.json({
        totalBooks,
        totalValue: parseFloat(totalValue.toFixed(2)),
        averagePrice: parseFloat(averagePrice.toFixed(2)),
        lowStockBooks,
        genreDistribution: genreStats
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      res.status(500).json({ error: 'Failed to fetch statistics' });
    }
  });
  
  // GET /api/books/genres - Get all unique genres
  router.get('/genres', (req, res) => {
    try {
      const genres = [...new Set(books.map(book => book.genre))].sort();
      res.json({ genres });
    } catch (error) {
      console.error('Error fetching genres:', error);
      res.status(500).json({ error: 'Failed to fetch genres' });
    }
  });
  
  // GET /api/books/:id - Get a specific book by ID
  router.get('/:id', param('id').isInt({ min: 1 }).withMessage('Book ID must be a positive integer'), handleValidationErrors, (req, res) => {
    try {
      const bookId = parseInt(req.params.id);
      const book = books.find(b => b.id === bookId);
      
      if (!book) {
        return res.status(404).json({ error: 'Book not found' });
      }
      
      res.json({ book });
    } catch (error) {
      console.error('Error fetching book:', error);
      res.status(500).json({ error: 'Failed to fetch book' });
    }
  });
  
  // POST /api/books - Create a new book
  router.post('/', validateBook, handleValidationErrors, (req, res) => {
    try {
      // Check if ISBN already exists
      const existingBook = books.find(b => b.isbn === req.body.isbn);
      if (existingBook) {
        return res.status(400).json({ error: 'A book with this ISBN already exists' });
      }
      
      const newBook = {
        id: nextId++,
        title: req.body.title.trim(),
        author: req.body.author.trim(),
        genre: req.body.genre.trim(),
        price: parseFloat(req.body.price),
        stock: parseInt(req.body.stock),
        publishedYear: parseInt(req.body.publishedYear),
        isbn: req.body.isbn.trim(),
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      books.push(newBook);
      
      res.status(201).json({
        message: 'Book created successfully',
        book: newBook
      });
    } catch (error) {
      console.error('Error creating book:', error);
      res.status(500).json({ error: 'Failed to create book' });
    }
  });
  
  // PUT /api/books/:id - Update a specific book
  router.put('/:id', 
    param('id').isInt({ min: 1 }).withMessage('Book ID must be a positive integer'),
    validateBook,
    handleValidationErrors,
    (req, res) => {
      try {
        const bookId = parseInt(req.params.id);
        const bookIndex = books.findIndex(b => b.id === bookId);
        
        if (bookIndex === -1) {
          return res.status(404).json({ error: 'Book not found' });
        }
        
        // Check if ISBN already exists (excluding current book)
        const existingBook = books.find(b => b.isbn === req.body.isbn && b.id !== bookId);
        if (existingBook) {
          return res.status(400).json({ error: 'A book with this ISBN already exists' });
        }
        
        const updatedBook = {
          ...books[bookIndex],
          title: req.body.title.trim(),
          author: req.body.author.trim(),
          genre: req.body.genre.trim(),
          price: parseFloat(req.body.price),
          stock: parseInt(req.body.stock),
          publishedYear: parseInt(req.body.publishedYear),
          isbn: req.body.isbn.trim(),
          updatedAt: new Date()
        };
        
        books[bookIndex] = updatedBook;
        
        res.json({
          message: 'Book updated successfully',
          book: updatedBook
        });
      } catch (error) {
        console.error('Error updating book:', error);
        res.status(500).json({ error: 'Failed to update book' });
      }
    }
  );
  
  // PATCH /api/books/:id/stock - Update only the stock of a book
  router.patch('/:id/stock',
    param('id').isInt({ min: 1 }).withMessage('Book ID must be a positive integer'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    handleValidationErrors,
    (req, res) => {
      try {
        const bookId = parseInt(req.params.id);
        const bookIndex = books.findIndex(b => b.id === bookId);
        
        if (bookIndex === -1) {
          return res.status(404).json({ error: 'Book not found' });
        }
        
        books[bookIndex].stock = parseInt(req.body.stock);
        books[bookIndex].updatedAt = new Date();
        
        res.json({
          message: 'Stock updated successfully',
          book: books[bookIndex]
        });
      } catch (error) {
        console.error('Error updating stock:', error);
        res.status(500).json({ error: 'Failed to update stock' });
      }
    }
  );
  
  // DELETE /api/books/:id - Delete a specific book
  router.delete('/:id', param('id').isInt({ min: 1 }).withMessage('Book ID must be a positive integer'), handleValidationErrors, (req, res) => {
    try {
      const bookId = parseInt(req.params.id);
      const bookIndex = books.findIndex(b => b.id === bookId);
      
      if (bookIndex === -1) {
        return res.status(404).json({ error: 'Book not found' });
      }
      
      const deletedBook = books.splice(bookIndex, 1)[0];
      
      res.json({
        message: 'Book deleted successfully',
        book: deletedBook
      });
    } catch (error) {
      console.error('Error deleting book:', error);
      res.status(500).json({ error: 'Failed to delete book' });
    }
  });
  
  // POST /api/books/bulk - Bulk create books
  router.post('/bulk', (req, res) => {
    try {
      const { books: newBooks } = req.body;
      
      if (!Array.isArray(newBooks) || newBooks.length === 0) {
        return res.status(400).json({ error: 'Books array is required and cannot be empty' });
      }
      
      const createdBooks = [];
      const errors = [];
      
      for (let i = 0; i < newBooks.length; i++) {
        const bookData = newBooks[i];
        
        // Basic validation
        if (!bookData.title || !bookData.author || !bookData.isbn) {
          errors.push({ index: i, error: 'Title, author, and ISBN are required' });
          continue;
        }
        
        // Check for duplicate ISBN
        if (books.find(b => b.isbn === bookData.isbn) || createdBooks.find(b => b.isbn === bookData.isbn)) {
          errors.push({ index: i, error: 'Duplicate ISBN' });
          continue;
        }
        
        const newBook = {
          id: nextId++,
          title: bookData.title.trim(),
          author: bookData.author.trim(),
          genre: bookData.genre?.trim() || 'Unknown',
          price: parseFloat(bookData.price) || 0,
          stock: parseInt(bookData.stock) || 0,
          publishedYear: parseInt(bookData.publishedYear) || new Date().getFullYear(),
          isbn: bookData.isbn.trim(),
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        createdBooks.push(newBook);
      }
      
      books.push(...createdBooks);
      
      res.status(201).json({
        message: `${createdBooks.length} books created successfully`,
        created: createdBooks.length,
        errors: errors.length,
        books: createdBooks,
        validationErrors: errors
      });
    } catch (error) {
      console.error('Error bulk creating books:', error);
      res.status(500).json({ error: 'Failed to bulk create books' });
    }
  });
  
  module.exports = router;