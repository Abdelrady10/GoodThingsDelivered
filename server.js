
const express = require('express');
const cors = require('cors');
const sql = require('mssql/msnodesqlv8');

const app = express();

app.use(cors());
app.use(express.json({ limit: '20mb' }));

// SQL Server configuration
const config = {
    server: 'localhost\\SQLEXPRESS',
    database: 'LocalDeliveryMarketplace_Team_49',
    driver: 'ODBC Driver 17 for SQL Server',
    options: {
        trustedConnection: true,
        trustServerCertificate: true,
        encrypt: false
    }
};

// Database tables
const tables = [
    'Zone', 'Users', 'User_Phone', 'Admin', 'Partner',
    'Rider', 'Customer', 'Address', 'Card', 'Business',
    'Business_Phone', 'Restaurant', 'Pharmacy', 'Blacklist',
    'Product', 'Favorite_Business', 'Favorite_Product',
    'Voucher', 'Cart', 'CartItem', 'Orders', 'SubOrder',
    'Delivery', 'Payment', 'Feedback'
];

let pool;

// Test route
app.get('/', (req, res) => {
    res.send('Marketplace backend is running!');
});

// Get all database data
app.get('/api/data', async (req, res) => {
    try {
        const data = {};

        for (const table of tables) {
            const result = await pool
                .request()
                .query(`SELECT * FROM dbo.[${table}]`);

            data[table] = result.recordset;
        }

        res.json(data);

    } catch (error) {
        console.error('DATABASE QUERY ERROR:', error);
        res.status(500).json({
            error: error.message
        });
    }
});

// Synchronize browser changes with SQL Server
const syncTables = [
    'Zone', 'Users', 'User_Phone', 'Admin', 'Partner', 'Rider',
    'Customer', 'Address', 'Card', 'Business', 'Business_Phone',
    'Restaurant', 'Pharmacy', 'Blacklist', 'Product',
    'Favorite_Business', 'Favorite_Product', 'Voucher',
    'Cart', 'CartItem', 'Orders', 'SubOrder', 'Delivery',
    'Payment', 'Feedback'
];

let tableMeta;

async function getTableMeta() {
    if (tableMeta) return tableMeta;

    const result = await pool.request().query(`
        SELECT
            c.TABLE_NAME,
            c.COLUMN_NAME,
            c.ORDINAL_POSITION,
            CASE
                WHEN pk.COLUMN_NAME IS NULL THEN 0
                ELSE 1
            END AS IS_PK,
            CASE
                WHEN COLUMNPROPERTY(
                    OBJECT_ID(
                        QUOTENAME(c.TABLE_SCHEMA) + '.' +
                        QUOTENAME(c.TABLE_NAME)
                    ),
                    c.COLUMN_NAME,
                    'IsIdentity'
                ) = 1 THEN 1
                ELSE 0
            END AS IS_IDENTITY
        FROM INFORMATION_SCHEMA.COLUMNS c
        LEFT JOIN (
            SELECT
                ku.TABLE_SCHEMA,
                ku.TABLE_NAME,
                ku.COLUMN_NAME
            FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
            JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE ku
                ON tc.CONSTRAINT_NAME = ku.CONSTRAINT_NAME
                AND tc.TABLE_SCHEMA = ku.TABLE_SCHEMA
                AND tc.TABLE_NAME = ku.TABLE_NAME
            WHERE tc.CONSTRAINT_TYPE = 'PRIMARY KEY'
        ) pk
            ON pk.TABLE_SCHEMA = c.TABLE_SCHEMA
            AND pk.TABLE_NAME = c.TABLE_NAME
            AND pk.COLUMN_NAME = c.COLUMN_NAME
        WHERE c.TABLE_SCHEMA = 'dbo'
        ORDER BY c.TABLE_NAME, c.ORDINAL_POSITION;
    `);

    tableMeta = {};

    for (const row of result.recordset) {
        if (!syncTables.includes(row.TABLE_NAME)) continue;

        const m = tableMeta[row.TABLE_NAME] ||= {
            columns: [],
            pk: [],
            identity: null
        };

        m.columns.push(row.COLUMN_NAME);

        if (row.IS_PK) {
            m.pk.push(row.COLUMN_NAME);
        }

        if (row.IS_IDENTITY) {
            m.identity = row.COLUMN_NAME;
        }
    }

    for (const t of syncTables) {
        if (!tableMeta[t] || !tableMeta[t].pk.length) {
            throw new Error(
                `Missing SQL primary-key metadata for ${t}`
            );
        }
    }

    return tableMeta;
}

const sameValue = (a, b) => {
    if (a instanceof Date) a = a.toISOString();
    if (b instanceof Date) b = b.toISOString();

    return JSON.stringify(a ?? null) ===
        JSON.stringify(b ?? null);
};

const rowKey = (row, keys) =>
    JSON.stringify(keys.map(k => row[k] ?? null));

// Save changes to SQL Server
app.post('/api/sync', async (req, res) => {
    const incoming = req.body && req.body.data;

    if (!incoming || typeof incoming !== 'object') {
        return res.status(400).json({
            error: 'Missing database snapshot.'
        });
    }

    const tx = new sql.Transaction(pool);

    try {
        const meta = await getTableMeta();

        // Validate incoming data
        for (const t of syncTables) {
            if (!Array.isArray(incoming[t])) {
                throw new Error(
                    `Invalid or missing table data: ${t}`
                );
            }

            for (const row of incoming[t]) {
                if (
                    !row ||
                    typeof row !== 'object' ||
                    Array.isArray(row)
                ) {
                    throw new Error(`Invalid row in ${t}`);
                }

                for (const key of Object.keys(row)) {
                    if (!meta[t].columns.includes(key)) {
                        throw new Error(
                            `Unknown column ${key} in ${t}`
                        );
                    }
                }

                for (const key of meta[t].pk) {
                    if (row[key] === undefined || row[key] === null) {
                        throw new Error(
                            `Missing key ${key} in ${t}`
                        );
                    }
                }
            }
        }

        await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        const current = {};

        // Read current database contents
        for (const t of syncTables) {
            const q = await new sql.Request(tx)
                .query(`SELECT * FROM dbo.[${t}]`);

            current[t] = q.recordset;
        }

        // Delete removed rows (child tables first)
        for (const t of [...syncTables].reverse()) {
            const m = meta[t];

            const wanted = new Set(
                incoming[t].map(r => rowKey(r, m.pk))
            );

            for (const old of current[t]) {
                if (!wanted.has(rowKey(old, m.pk))) {
                    const reqq = new sql.Request(tx);

                    const where = m.pk.map((k, i) => {
                        reqq.input(`k${i}`, old[k]);
                        return `[${k}] = @k${i}`;
                    }).join(' AND ');

                    await reqq.query(
                        `DELETE FROM dbo.[${t}] WHERE ${where}`
                    );
                }
            }
        }

        // Insert and update rows (parent tables first)
        for (const t of syncTables) {
            const m = meta[t];

            const oldMap = new Map(
                current[t].map(r => [rowKey(r, m.pk), r])
            );

            const hasIdentityRows =
                !!m.identity &&
                incoming[t].some(
                    r => r[m.identity] !== undefined &&
                    !oldMap.has(rowKey(r, m.pk))
                );

            if (hasIdentityRows) {
                await new sql.Request(tx).query(
                    `SET IDENTITY_INSERT dbo.[${t}] ON`
                );
            }

            try {
                for (const row of incoming[t]) {
                    const key = rowKey(row, m.pk);
                    const old = oldMap.get(key);

                    const cols = m.columns.filter(
                        c => Object.prototype.hasOwnProperty.call(row, c)
                    );

                    // Insert new row
                    if (!old) {
                        const reqq = new sql.Request(tx);

                        cols.forEach((c, i) => {
                            reqq.input(
                                `p${i}`,
                                row[c] === undefined ? null : row[c]
                            );
                        });

                        await reqq.query(`
                            INSERT INTO dbo.[${t}]
                            (${cols.map(c => `[${c}]`).join(',')})
                            VALUES
                            (${cols.map((c, i) => `@p${i}`).join(',')})
                        `);
                    }

                    // Update existing row
                    else {
                        const changed = cols.filter(
                            c =>
                                !m.pk.includes(c) &&
                                !sameValue(row[c], old[c])
                        );

                        if (changed.length) {
                            const reqq = new sql.Request(tx);

                            changed.forEach((c, i) => {
                                reqq.input(`v${i}`, row[c]);
                            });

                            const where = m.pk.map((k, i) => {
                                reqq.input(`k${i}`, old[k]);
                                return `[${k}] = @k${i}`;
                            }).join(' AND ');

                            await reqq.query(`
                                UPDATE dbo.[${t}]
                                SET ${changed.map(
                                    (c, i) => `[${c}] = @v${i}`
                                ).join(',')}
                                WHERE ${where}
                            `);
                        }
                    }
                }
            } finally {
                if (hasIdentityRows) {
                    await new sql.Request(tx).query(
                        `SET IDENTITY_INSERT dbo.[${t}] OFF`
                    );
                }
            }
        }

        await tx.commit();

        res.json({
            ok: true,
            message: 'Database changes saved.'
        });

    } catch (error) {
        try {
            await tx.rollback();
        } catch (_) {}

        console.error('DATABASE SYNC ERROR:', error);

        res.status(500).json({
            error: error.message ||
                'Could not save database changes.'
        });
    }
});

// Connect to SQL Server and start server
async function startServer() {
    try {
        console.log('Connecting to SQL Server...');

        pool = await sql.connect(config);

        console.log('Connected to SQL Server successfully!');

        app.listen(3000, () => {
            console.log(
                'Backend running at http://localhost:3000'
            );
        });

    } catch (error) {
        console.error('SQL SERVER CONNECTION FAILED:');
        console.error(error);
    }
}

startServer();
