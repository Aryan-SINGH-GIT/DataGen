/**
 * datagen.js - A CLI utility to generate realistic JSON data based on a schema (JSON or JS).
 *
 * Usage:
 *   node datagen.js <entity> <count> [schemaPath]
 *
 * Requirements:
 *   - Node.js
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Default Configuration
const DEFAULT_SCHEMA_JSON = path.join(__dirname, 'schema.json');
const DEFAULT_SCHEMA_JS = path.join(__dirname, 'model.Schema.js');

// Mock Data Source
const FIRST_NAMES = ['James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda', 'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen'];
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];
const PRODUCTS = ['Widget', 'Gadget', 'Thingamajig', 'Doohickey', 'Contraption', 'Device', 'Mechanism', 'Apparatus'];

// Helper Functions
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];
const generateUuid = (prefix = '') => `${prefix}${crypto.randomBytes(8).toString('hex')}`;

/**
 * Field Generators Registry
 */
const generators = {
    uuid: (config) => generateUuid(config.prefix),

    name: () => `${randomChoice(FIRST_NAMES)} ${randomChoice(LAST_NAMES)}`,

    word: () => randomChoice(PRODUCTS),

    email: (config, currentRecord) => {
        let base = 'user';
        if (currentRecord.name) {
            base = currentRecord.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        }
        return `${base}${randomInt(1, 99)}@example.com`;
    },

    int: (config) => randomInt(config.min || 0, config.max || 100),

    float: (config) => {
        const val = Math.random() * ((config.max || 100) - (config.min || 0)) + (config.min || 0);
        return parseFloat(val.toFixed(config.fixed || 2));
    },

    boolean: () => Math.random() > 0.5,

    enum: (config) => {
        if (!config.values || !Array.isArray(config.values)) return null;
        return randomChoice(config.values);
    },

    date: () => new Date().toISOString(),

    ref: (config) => {
        if (!config.source || !config.key || !config.field) {
            console.error(`Error: 'ref' field missing config (source, key, field).`);
            process.exit(1);
        }

        const sourcePath = path.resolve(process.cwd(), config.source);
        if (!fs.existsSync(sourcePath)) {
            console.error(`Error: Reference file not found: ${sourcePath}`);
            console.error(`Please generate ${path.basename(sourcePath)} first.`);
            process.exit(1);
        }

        try {
            const data = JSON.parse(fs.readFileSync(sourcePath, 'utf-8'));
            const list = data[config.key];
            if (!list || !Array.isArray(list) || list.length === 0) {
                console.error(`Error: Reference key '${config.key}' in ${path.basename(sourcePath)} is empty or invalid.`);
                process.exit(1);
            }
            return randomChoice(list)[config.field];
        } catch (err) {
            console.error(`Error reading reference file: ${err.message}`);
            process.exit(1);
        }
    }
};

/**
 * Infers the best generator type based on field name and JS type.
 */
function inferConfig(key, rawValue) {
    // If rawValue IS String, Number, etc. (the actual constructor functions)
    if (rawValue === String) {
        if (/email/i.test(key)) return { type: 'email' };
        if (/name/i.test(key)) return { type: 'name' };
        if (/id/i.test(key)) return { type: 'uuid' };
        return { type: 'word' };
    }
    if (rawValue === Number) {
        if (/price|amount|cost/i.test(key)) return { type: 'float', min: 0, max: 1000, fixed: 2 };
        if (/age/i.test(key)) return { type: 'int', min: 18, max: 80 };
        return { type: 'int', min: 0, max: 100 };
    }
    if (rawValue === Date) return { type: 'date' };
    if (rawValue === Boolean) return { type: 'boolean' };

    // If it's an object configuration already
    if (typeof rawValue === 'object' && rawValue !== null) {
        // Handle { type: String } etc.
        let type = rawValue.type;

        if (type === String) {
            if (rawValue.format === 'email' || /email/i.test(key)) type = 'email';
            else if (/name/i.test(key)) type = 'name';
            else type = 'word';
        } else if (type === Number) {
            type = (rawValue.fixed || /price|amount/i.test(key)) ? 'float' : 'int';
        } else if (type === Date) {
            type = 'date';
        } else if (type === Boolean) {
            type = 'boolean';
        }

        return { ...rawValue, type };
    }

    console.warn(`Unknown type definition for field '${key}'. Defaulting to word string.`);
    return { type: 'word' };
}

/**
 * Normalizes a JS schema object into our internal JSON schema format.
 */
function normalizeSchema(rawSchema) {
    const normalized = {};

    for (const [entityName, entityDef] of Object.entries(rawSchema)) {
        const fields = {};
        const meta = entityDef._meta || {};

        for (const [key, value] of Object.entries(entityDef)) {
            if (key === '_meta') continue;
            fields[key] = inferConfig(key, value);
        }

        // Default output path if not specified
        const output = meta.output || `data/${entityName}.json`;

        normalized[entityName] = {
            output,
            fields
        };
    }
    return normalized;
}

/**
 * Loads and parses the schema file.
 */
function loadSchema(schemaPath) {
    if (!fs.existsSync(schemaPath)) {
        console.error(`Error: Schema file not found at ${schemaPath}`);
        process.exit(1);
    }

    const ext = path.extname(schemaPath);
    if (ext === '.js') {
        try {
            const raw = require(schemaPath);
            return normalizeSchema(raw);
        } catch (err) {
            console.error(`Error loading JS schema: ${err.message}`);
            process.exit(1);
        }
    } else {
        try {
            return JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
        } catch (err) {
            console.error(`Error parsing schema JSON: ${err.message}`);
            process.exit(1);
        }
    }
}

/**
 * Core Data Generation Logic (same as before)
 */
function generateData(entityName, entitySchema, count) {
    const results = [];
    const fields = entitySchema.fields;

    // Ensure dir exists
    const outputPath = path.resolve(process.cwd(), entitySchema.output);
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    console.log(`Generating ${count} ${entityName} -> ${outputPath}...`);

    for (let i = 0; i < count; i++) {
        const record = {};
        for (const [fieldName, fieldConfig] of Object.entries(fields)) {
            const generator = generators[fieldConfig.type];
            if (!generator) {
                // Fallback or skip
                continue;
            }
            record[fieldName] = generator(fieldConfig, record);
        }
        results.push(record);
    }

    const outputData = {};
    outputData[entityName] = results;

    fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2));
    console.log(`Success.`);
}

/**
 * Main Execution
 */
function main() {
    const args = process.argv.slice(2);

    if (args.length < 2) {
        console.log('Usage: node datagen.js <entity> <count> [schemaPath]');
        process.exit(1);
    }

    const entityName = args[0];
    const count = parseInt(args[1], 10);

    let schemaPath = args[2] ? path.resolve(args[2]) : null;

    // Auto-detect default if not provided
    if (!schemaPath) {
        if (fs.existsSync(DEFAULT_SCHEMA_JS)) schemaPath = DEFAULT_SCHEMA_JS;
        else if (fs.existsSync(DEFAULT_SCHEMA_JSON)) schemaPath = DEFAULT_SCHEMA_JSON;
        else {
            console.error("No schema file found (checked model.Schema.js and schema.json).");
            process.exit(1);
        }
    }

    if (isNaN(count) || count <= 0) {
        console.error('Error: Count must be a positive integer.');
        process.exit(1);
    }

    const schema = loadSchema(schemaPath);

    if (!schema[entityName]) {
        console.error(`Error: Entity '${entityName}' not defined in schema.`);
        console.error(`Available entities: ${Object.keys(schema).join(', ')}`);
        process.exit(1);
    }

    generateData(entityName, schema[entityName], count);
}

main();
