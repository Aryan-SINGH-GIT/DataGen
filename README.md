# DataGen - CLI Data Generation Utility

## 1. Problem Statement
Backend developers often need realistic datasets to test APIs, populate databases for local development, or verify frontend integration. Manually creating JSON files is tedious, error-prone, and lacks the relationship integrity needed for complex data models (e.g., Orders belonging to valid Users).

**DataGen** solves this by providing a lightweight, dependency-free Node.js CLI tool that generates realistic, relationally consistent JSON data based on customizable schemas.

## 2. How to Run

### Prerequisites
- Node.js installed (v14+ recommended)
- No external npm packages required (Standard Library only)

### Basics
Run the script using `node`:
```bash
node datagen.js <entity> <count> [schemaFile]
```

### Examples

**1. Generate Users**
Uses the default `model.Schema.js` to create 10 users.
```bash
node datagen.js users 10 model.Schema.js
```
*Output: `data/users_js.json`*

**2. Generate Orders**
Creates 50 orders. The tool automatically reads the generated users file to ensure every order is linked to a valid `userId`.
```bash
node datagen.js orders 50 model.Schema.js
```
*Output: `data/orders_js.json`*

**3. Generate Custom Entity (New!)**
The tool is extensible. If you add `posts` to your schema, you can run:
```bash
node datagen.js posts 20 model.Schema.js
```

## 3. Design Decisions

### A. Schema-Driven Architecture
Instead of hardcoding "Users" and "Orders" logic inside the script, I implemented a **generic engine** that parses a schema definition. This allows users to add new entities (like Products, Comments, Posts) without changing the core code.

### B. Mongoose-Like Syntax
To make the tool familiar to Node.js developers, I supported a JavaScript-based schema (`model.Schema.js`) that mimics Mongoose. 
- `name: String` infers a name generator.
- `age: Number` infers an integer generator.
- `price: { type: Number, fixed: 2 }` infers a float generator.

### C. Standard Library Only
The constraint was to use only standard libraries (`fs`, `path`, `crypto`). 
- **Randomness**: Used `Math.random` for basic data and `crypto` for generating unique collision-resistant IDs (`u_...`).
- **File System**: Sync methods (`fs.writeFileSync`) were chosen for simplicity as this is a build-time/dev-tool utility where running sync is acceptable.

### D. Reference Integrity
The `ref` type allows one entity to look up data from another's output file. This ensures referential integrity (e.g., an Order cannot exist for a non-existent User).

## 4. Sample Output
**Users JSON:**
```json
[
  {
    "id": "usr_8e14a3ea",
    "name": "Charles Martin",
    "email": "charlesmartin12@example.com",
    "role": "GUEST"
  }
  ...
]
```

**Orders JSON:**
```json
[
  {
    "id": "ord_0a5dab3b",
    "userId": "usr_8e14a3ea", // Matches User ID above
    "price": 483.62,
    "status": "COMPLETED"
  }
  ...
]
```

## 5. Demo Video
*[Insert YouTube Link Here]*
- **Problem**: Showing the pain of manual JSON creation.
- **Solution**: Running the CLI to generate 1000s of consistent records.
- **Design**: Walkthrough of `model.Schema.js` config.
