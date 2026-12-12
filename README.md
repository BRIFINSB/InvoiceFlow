# InvoiceFlow

Enterprise-inspired Invoice Management and Financial Workflow System.

## Overview

InvoiceFlow is a full-stack application designed to simplify invoice management, approval workflows, payment tracking, and financial monitoring.

## Key Features

- Financial Dashboard
- Invoice Creation and Management
- OCR-based Smart Invoice Capture
- Invoice Approval and Rejection
- Payment Status Tracking
- Rule-based Risk Intelligence
- Financial Analytics
- Employee Management
- Role-Based Access Control
- JWT Authentication
- Security Activity Monitoring
- Login Rate Limiting
- Password Management
- Audit History
- Light and Dark Themes

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Java 21, Spring Boot |
| Database | PostgreSQL |
| Security | Spring Security, JWT, BCrypt |
| OCR | Tesseract, Apache PDFBox |
| Analytics | Recharts |
| Build Tools | Maven, npm |

## System Architecture

React Frontend
        |
        v
Spring Boot REST API
        |
        v
PostgreSQL Database

## User Roles

- ADMIN - System and employee management
- FINANCE - Invoice creation and payment tracking
- APPROVER - Invoice approval and rejection

## Project Status

- Backend build: Successful
- Frontend build: Successful
- Comprehensive functionality testing: Pending
- Cloud deployment: Not planned currently

## Security

Database credentials and JWT secrets must be configured
using environment variables.

## Purpose

Developed as a full-stack software engineering portfolio
project demonstrating Java backend development, REST APIs,
database integration, authentication and frontend development.
