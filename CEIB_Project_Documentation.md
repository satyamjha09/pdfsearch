# CEIB Document Search System

## 🎯 Introduction

A full-stack document search and management system that enables intelligent search across PDF documents and Excel files with advanced filtering capabilities. Built for efficient document discovery and content analysis.

## ⚡ Key Features

- **Smart Search**: Elasticsearch-powered full-text search with relevance scoring
- **Multi-format Support**: PDF and Excel file processing and search
- **Advanced Filters**: Filter by GSTIN, Bank Accounts, Vehicle Numbers, Sections, Entities, Recipients, Suppliers
- **PDF Viewer**: In-browser PDF viewing with direct file access
- **Excel Download**: Direct Excel file download functionality
- **Real-time Filtering**: Dynamic filter options based on search results
- **Metadata Extraction**: Automatic extraction and indexing of document metadata

## 🏗️ Project Structure

```
Ceib-new Design/
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx          # Main application component
│   │   ├── assets/          # Icons and static assets
│   │   └── filters.js       # Filter utilities
│   └── package.json         # Frontend dependencies
├── backend/                 # Node.js + Express backend
│   ├── src/
│   │   ├── index.js         # Main server file
│   │   └── file_loader.js   # PDF/Excel processing
│   └── pdf_files/           # Document storage
└── README.md
```

## 🛠️ Major Technologies

### Frontend

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Axios** - HTTP client
- **React PDF Viewer** - PDF display component

### Backend

- **Node.js + Express** - Server framework
- **Elasticsearch** - Search engine and document indexing
- **MongoDB** - Metadata storage
- **PDF.js** - PDF text extraction
- **CORS** - Cross-origin resource sharing

### Infrastructure

- **Elastic Cloud** - Managed Elasticsearch service
- **File System** - Local document storage

## ⚠️ Tech Debt & Issues

### Code Quality

- **State Management**: 50+ useState hooks in single component - needs Redux/Zustand
- **Component Size**: 1200+ line App.jsx needs modularization
- **Error Handling**: Inconsistent error handling across API calls
- **Code Duplication**: Repetitive filter components and logic

### Performance

- **Bundle Size**: No code splitting or lazy loading
- **Memory Leaks**: PDF blob URLs not properly cleaned up
- **Re-renders**: Excessive re-renders due to complex useEffect dependencies

### Security

- **API Keys**: Hardcoded Elasticsearch credentials in source code
- **CORS**: Overly permissive CORS configuration
- **Input Validation**: Missing server-side input sanitization

### Architecture

- **Tight Coupling**: Frontend directly coupled to Elasticsearch structure
- **No Caching**: Missing response caching mechanisms
- **File Storage**: Local file system instead of cloud storage

## 💡 Suggestions

### Immediate (High Priority)

1. **Environment Variables**: Move all credentials to .env files
2. **Component Refactoring**: Split App.jsx into smaller, focused components
3. **State Management**: Implement Redux Toolkit or Zustand
4. **Error Boundaries**: Add React error boundaries for better UX

### Short Term

1. **API Layer**: Create abstraction layer between frontend and Elasticsearch
2. **Caching**: Implement Redis for search result caching
3. **File Upload**: Add drag-and-drop file upload functionality
4. **Testing**: Add unit and integration tests

### Long Term

1. **Microservices**: Split into document processing and search services
2. **Cloud Storage**: Migrate to AWS S3 or similar for file storage
3. **Authentication**: Implement user authentication and authorization
4. **Analytics**: Add search analytics and usage tracking

---

_Last Updated: October 2024_
