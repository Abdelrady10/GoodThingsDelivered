/*
 * 5_STACK server
 * ----------------------------------------------------------------------------
 * - Serves the website from /public (so the page and the API share one origin).
 * - Every action calls the matching Milestone 2 stored procedure / function / view.
 *   The website never edits tables directly and no business logic lives in the browser.
 * - The signed-in user is kept in a server session. The browser never sends its own
 *   user id: the server injects it, and it only returns the rows that user may see.
 *
 * Settings come from a .env file (see .env.example). Run with:  npm start
 */
require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const sql = require('mssql/msnodesqlv8');

const PORT = Number(process.env.PORT) || 3000;
// Windows login by default. Set DB_USER and DB_PASSWORD in .env to use a SQL Server login instead.
const sqlLogin = !!process.env.DB_USER;
const config = {
    server: process.env.DB_SERVER || 'localhost\\SQLEXPRESS',
    database: process.env.DB_NAME || 'LocalDeliveryMarketplace_Team_49',
    driver: process.env.DB_DRIVER || 'ODBC Driver 17 for SQL Server',
    ...(sqlLogin ? { user: process.env.DB_USER, password: process.env.DB_PASSWORD || '' } : {}),
    options: { trustedConnection: !sqlLogin, trustServerCertificate: true, encrypt: false }
};

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(session({
    name: '5stack.sid',
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 }
}));
app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'same-origin');
    // Block cross-site POSTs (CSRF): the Origin must be this same host.
    const origin = req.get('origin');
    if (req.method === 'POST' && origin) {
        try {
            if (new URL(origin).host !== req.get('host')) return res.status(403).json({ code: -3, message: 'Blocked request.' });
        } catch (_) { return res.status(403).json({ code: -3, message: 'Blocked request.' }); }
    }
    next();
});

let pool;

/* ------------------------------------------------------------------ helpers */
// Typed parameters. date/time travel as text and are CAST inside SQL so the driver never guesses.
const toInt = v => { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isInteger(n) ? n : null; };
const toNum = v => { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const P = {
    int: v => ({ t: sql.Int, v: toInt(v) }),
    str: (v, n = 255) => {
        if (v === null || v === undefined) return { t: sql.VarChar(n), v: null };
        const s = String(v).trim();
        return { t: sql.VarChar(n), v: s === '' ? null : s, bad: s.length > n };
    },
    pw: (v, n = 30) => (typeof v === 'string' && v !== '' ? { t: sql.VarChar(n), v, bad: v.length > n } : { t: sql.VarChar(n), v: null }),
    chr: (v, n) => {
        const p = P.str(v, n); p.cast = `char(${n})`; return p;
    },
    dec: v => ({ t: sql.Decimal(10, 2), v: toNum(v) }),
    bit: v => ({ t: sql.Bit, v: v === null || v === undefined ? null : !!v }),
    date: v => ({ t: sql.VarChar(10), v: /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null, cast: 'date' }),
    time: v => ({ t: sql.VarChar(8), v: /^\d{2}:\d{2}(:\d{2})?$/.test(String(v || '')) ? String(v) : null, cast: 'time' })
};

// EXEC only accepts constants and variables as arguments, never expressions such as CAST(...).
// So every value that needs a CAST is first stored in a typed variable (@c_name) and that
// variable is what the procedure receives.
function bind(request, params) {
    const pre = [], args = [];
    for (const [k, p] of Object.entries(params)) {
        request.input(k, p.t, p.v);
        if (p.cast) {
            pre.push(`DECLARE @c_${k} ${p.cast} = CAST(@${k} AS ${p.cast});`);
            args.push(`@${k} = @c_${k}`);
        } else {
            args.push(`@${k} = @${k}`);
        }
    }
    return { pre, args };
}

// Run a stored procedure and return its return code (0 = success, negative = Section 2.4 code).
async function callProc(name, params = {}) {
    if (Object.values(params).some(p => p.bad)) return -1;
    try {
        const request = pool.request();
        const { pre, args } = bind(request, params);
        const res = await request.query(`SET NOCOUNT ON; ${pre.join(' ')} DECLARE @rc int; EXEC @rc = dbo.[${name}] ${args.join(', ')}; SELECT @rc AS rc;`);
        const last = res.recordsets[res.recordsets.length - 1];
        const rc = last && last[0] ? last[0].rc : 0;
        return rc === null || rc === undefined ? 0 : rc;
    } catch (e) {
        console.error(`PROCEDURE ${name} FAILED:`, e.message);
        return -1;
    }
}

// Run a SELECT (views, table-valued and scalar functions, scoped reads).
async function rows(text, params = {}) {
    const request = pool.request();
    for (const [k, p] of Object.entries(params)) request.input(k, p.t, p.v);
    const res = await request.query(text);
    return res.recordset || [];
}
const one = async (text, params) => (await rows(text, params))[0];
const exists = async (text, params) => !!(await one(text, params));

// Everything that leaves the server as data is HTML-escaped once, here. The page inserts
// these values with innerHTML, so a business called <script> can never run code.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = v => {
    if (typeof v === 'string') return v.replace(/[&<>"']/g, c => ESC[c]);
    if (Array.isArray(v)) return v.map(esc);
    if (v && typeof v === 'object' && !(v instanceof Date)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, esc(x)]));
    return v;
};
const data = (res, payload) => res.json(esc({ code: 0, ...payload }));
const done = (res, code, extra = {}) => res.json({ code, ...extra });
const wrap = fn => async (req, res) => {
    try { await fn(req, res); } catch (e) {
        console.error('REQUEST FAILED:', req.method, req.path, e);
        res.status(500).json({ code: -1, message: 'Something went wrong on the server. Please try again in a moment.' });
    }
};
const need = role => (req, res, next) => {
    const u = req.session && req.session.user;
    if (u && u.role === role) return next();
    res.status(401).json({ code: -3, auth: true, message: 'Please sign in again to continue.' });
};
const needAny = (req, res, next) => {
    if (req.session && req.session.user) return next();
    res.status(401).json({ code: -3, auth: true, message: 'Please sign in again to continue.' });
};
const uid = req => req.session.user.id;
const range = req => {
    const f = String(req.query.from || ''), t = String(req.query.to || ''), d = String(req.query.day || '');
    const ok = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
    return { from: ok(f) ? f : null, to: ok(t) ? t : null, day: ok(d) ? d : null };
};

/* ------------------------------------------------- scoped snapshot (reads) */
const TABLES = ['Zone', 'Users', 'User_Phone', 'Admin', 'Partner', 'Rider', 'Customer', 'Address', 'Card', 'Business',
    'Business_Phone', 'Restaurant', 'Pharmacy', 'Blacklist', 'Product', 'Favorite_Business', 'Favorite_Product',
    'Voucher', 'Cart', 'CartItem', 'Orders', 'SubOrder', 'Delivery', 'Payment', 'Feedback'];
let COLS = null;

async function loadColumns() {
    const res = await rows(`SELECT TABLE_NAME AS t, COLUMN_NAME AS c, DATA_TYPE AS d
                            FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = 'dbo' ORDER BY TABLE_NAME, ORDINAL_POSITION`);
    COLS = {};
    for (const r of res) (COLS[r.t] ||= []).push({ name: r.c, type: r.d });
    for (const t of TABLES) if (!COLS[t]) throw new Error(`Table ${t} was not found. Did you run the database script?`);
}

// Dates, times and bits are converted in SQL so the browser gets plain text and numbers.
function cols(table, { omit = [], mask = {} } = {}) {
    return COLS[table].filter(c => !omit.includes(c.name)).map(c => {
        const n = `x.[${c.name}]`;
        let e = n;
        if (mask[c.name]) e = mask[c.name];
        else if (c.type === 'time') e = `CONVERT(varchar(5), ${n}, 108)`;
        else if (c.type === 'date') e = `CONVERT(varchar(10), ${n}, 23)`;
        else if (['datetime', 'datetime2', 'smalldatetime'].includes(c.type)) e = `CONVERT(varchar(19), ${n}, 120)`;
        else if (c.type === 'bit') e = `CAST(${n} AS int)`;
        return `${e} AS [${c.name}]`;
    }).join(', ');
}

const NO_SECRETS = ['password', 'email', 'dob'];
const CART_OWN = `(SELECT cart_id FROM dbo.Cart WHERE customer_id = @uid)`;
const ORD_OWN = `(SELECT order_id FROM dbo.Orders WHERE cart_id IN ${CART_OWN})`;
const SUB_OWN = `(SELECT suborder_id FROM dbo.SubOrder WHERE order_id IN ${ORD_OWN})`;
const BIZ_MINE = `(SELECT business_id FROM dbo.Business WHERE partner_id = @uid)`;
const SUB_BIZ = `(SELECT suborder_id FROM dbo.SubOrder WHERE business_id IN ${BIZ_MINE})`;

const SCOPES = {
    // Admins run the platform, so they see platform rows, but never passwords, emails, cards or wallets.
    admin: [
        ['Zone'], ['Users', { omit: NO_SECRETS }], ['Admin'], ['Partner'],
        ['Rider', { omit: ['plate_no', 'license_no'] }], ['Customer', { omit: ['wallet_balance'] }],
        ['Business'], ['Restaurant'], ['Pharmacy'], ['Blacklist'], ['Product'], ['Voucher'],
        ['Cart'], ['CartItem'], ['Orders'], ['SubOrder'], ['Delivery'], ['Payment', { omit: ['card_id'] }], ['Feedback']
    ],
    partner: [
        ['Zone'], ['Users', { omit: NO_SECRETS, where: 'x.user_id = @uid' }], ['Partner', { where: 'x.partner_id = @uid' }],
        ['Business', { where: 'x.partner_id = @uid' }], ['Business_Phone', { where: `x.business_id IN ${BIZ_MINE}` }],
        ['Restaurant', { where: `x.business_id IN ${BIZ_MINE}` }], ['Pharmacy', { where: `x.business_id IN ${BIZ_MINE}` }],
        ['Product', { where: `x.business_id IN ${BIZ_MINE}` }], ['SubOrder', { where: `x.business_id IN ${BIZ_MINE}` }],
        ['Feedback', { where: `x.suborder_id IN ${SUB_BIZ}` }]
    ],
    rider: [
        ['Zone'], ['Users', { omit: NO_SECRETS, where: 'x.user_id = @uid' }], ['Rider', { where: 'x.rider_id = @uid' }]
    ],
    // Customers get no raw Business / Product / Cart / Order tables: those pages are fed by the
    // Milestone 2 views/functions and the helpers (see buildState), so no rule is re-implemented here.
    customer: [
        ['Zone'],
        ['Users', { omit: NO_SECRETS, where: 'x.user_id = @uid' }],
        ['Favorite_Business', { where: 'x.customer_id = @uid' }], ['Favorite_Product', { where: 'x.customer_id = @uid' }],
        ['Feedback', { where: `x.suborder_id IN ${SUB_OWN}` }]
    ]
};

async function buildState(role, id) {
    const out = {};
    for (const t of TABLES) out[t] = [];
    for (const [t, opt = {}] of SCOPES[role]) {
        out[t] = await rows(`SELECT ${cols(t, opt)} FROM dbo.[${t}] x ${opt.where ? 'WHERE ' + opt.where : ''}`, { uid: P.int(id) });
    }
    // Facts that come straight from Milestone 2 views and functions.
    const extra = {
        ratings: await rows(`SELECT business_id, avg_rating, ratings_count FROM dbo.BusinessRatingsSummary`),
        zperf: await rows(`SELECT zone_id, delivery_count, avg_tracking_time FROM dbo.ZoneDeliveryPerformance`)
    };
    if (role === 'admin') {
        extra.pending = await rows(`SELECT business_id, business_name, business_type, zone_name, partner_name FROM dbo.PendingBusinessApprovals`);
        extra.allBiz = await rows(`SELECT business_id, business_name, business_type, zone_name, partner_name, status,
                                          CONVERT(varchar(5), opening_hour, 108) AS opening_hour,
                                          CONVERT(varchar(5), closing_hour, 108) AS closing_hour
                                   FROM dbo.allBusinessProfiles ORDER BY business_name`);
        extra.suspended = await rows(`SELECT business_id, business_name, zone_name, suspension_reason FROM dbo.h_SuspendedBusinesses`);
        extra.adminProfile = (await rows(`SELECT admin_id, admin_name, role, zone_id, zone_name FROM dbo.h_AdminProfile(@uid)`, { uid: P.int(id) }))[0] || null;
        extra.adminList = await rows(`SELECT admin_id, admin_name, username, role, zone_name FROM dbo.h_AdminList ORDER BY admin_name`);
        extra.customerList = await rows(`SELECT customer_id, customer_name, username, account_status, active_zone FROM dbo.h_CustomerList ORDER BY customer_name`);
        extra.activeVouchers = await rows(`SELECT voucher_id, promo_code, customer_id, CAST(is_percentage AS int) AS is_percentage, amount,
                                                  CONVERT(varchar(10), expiry_date, 23) AS expiry_date
                                           FROM dbo.ActiveVouchers ORDER BY expiry_date`);
        // BR-3: a Zone Admin can only blacklist customers with an address in their zone (h_BlacklistableCustomers uses the same check as Blacklist_Customer).
        extra.blacklistable = await rows(`SELECT customer_id, customer_name, username, active_zone FROM dbo.h_BlacklistableCustomers(@uid) ORDER BY customer_name`, { uid: P.int(id) });
        extra.bpz = await rows(`SELECT zone_id, business_count FROM dbo.BusinessesPerZone`);
        extra.blacklisted = await rows(`SELECT customer_id, customer_name, reason, admin_id, blacklisted_by FROM dbo.h_BlacklistedCustomers`);
        extra.reconcile = await rows(`SELECT order_id, expected_total, order_total, payment_amount FROM dbo.Reconcile_Order_Totals()`);
        extra.health = (await rows(`SELECT active_businesses, available_riders, orders_today, avg_delivery_time_today, low_ratings_today FROM dbo.Platform_Health_Snapshot()`))[0] || {};
    }
    if (role === 'partner') {
        extra.myBiz = (await rows(`SELECT business_id, business_name, description, link_website, business_type, cuisine_type, food_category, pharmacy_type,
                                          zone_id, zone_name, CONVERT(varchar(5), opening_hour, 108) AS opening_hour,
                                          CONVERT(varchar(5), closing_hour, 108) AS closing_hour, expected_delivery_time, status, suspension_reason
                                   FROM dbo.h_MyBusiness(@uid)`, { uid: P.int(id) }))[0] || null;
        extra.bizPhones = extra.myBiz
            ? await rows(`SELECT phone FROM dbo.h_BusinessPhones(@b)`, { b: P.int(extra.myBiz.business_id) })
            : [];
        // 3.4c: the partner's products come from the Milestone 2 helper h_MyProducts.
        extra.myProducts = await rows(`SELECT product_id, product_name, description, category, price, discount_amount, final_price,
                                              CAST(is_available AS int) AS is_available
                                       FROM dbo.h_MyProducts(@uid) ORDER BY product_name`, { uid: P.int(id) });
    }
    if (role === 'rider') {
        extra.active = await rows(`SELECT delivery_id, order_id, suborder_id, business_name, customer_name, address_description, zone_name, status,
                                          CONVERT(varchar(19), assigned_at, 120) AS assigned_at
                                   FROM dbo.My_Active_Deliveries(@uid)`, { uid: P.int(id) });
        // 3.4e: the rider home page comes from the Milestone 2 helper h_RiderProfile.
        extra.profile = (await rows(`SELECT rider_id, rider_name, zone_name, vehicle_type, plate_no,
                                            CAST(is_available AS int) AS is_available, account_status
                                     FROM dbo.h_RiderProfile(@uid)`, { uid: P.int(id) }))[0] || null;
    }
    if (role === 'customer') {
        const me = { uid: P.int(id) };
        extra.profile = (await rows(`SELECT customer_id, customer_name, account_status, wallet_balance, active_address_id, active_address,
                                            active_zone_id, active_zone
                                     FROM dbo.h_CustomerProfile(@uid)`, me))[0] || {};
        extra.addresses = await rows(`SELECT address_id, description, zone_id, zone_name, CAST(is_active AS int) AS is_active
                                      FROM dbo.h_MyAddresses(@uid) ORDER BY address_id`, me);
        extra.biz = await rows(`SELECT business_id, business_name, business_type, cuisine_type, food_category, pharmacy_type, description,
                                       link_website, zone_id, zone_name, opening_hour, closing_hour, is_open_now, expected_delivery_time,
                                       avg_rating, ratings_count, same_zone
                                FROM dbo.h_DiscoverBusinesses(@uid) ORDER BY same_zone DESC, business_name`, me);
        extra.categories = (await rows(`SELECT category FROM dbo.h_ProductCategories() ORDER BY category`)).map(r => r.category);
        extra.favBiz = await rows(`SELECT business_id, business_name, avg_rating, is_active FROM dbo.h_MyFavoriteBusinesses(@uid) ORDER BY business_name`, me);
        extra.favProducts = await rows(`SELECT product_id, product_name, business_name, is_orderable, price, final_price
                                        FROM dbo.h_MyFavoriteProducts(@uid) ORDER BY product_name`, me);
        extra.rec = await rows(`SELECT product_id, product_name, business_name, category, final_price FROM dbo.Recommended_Products(@uid)`, me);
        extra.myCards = await rows(`SELECT card_id, card_holder_name, last_four_digits,
                                           CONVERT(varchar(10), expiration_date, 23) AS expiration_date
                                    FROM dbo.h_MyCards(@uid)`, me);
        const activeCartRow = await one(`SELECT dbo.h_MyActiveCart(@uid) AS cid`, me);
        extra.activeCartId = activeCartRow ? activeCartRow.cid : null;
        extra.cartItems = extra.activeCartId
            ? await rows(`SELECT product_id, product_name, business_id, business_name, quantity, notes, unit_price, line_total,
                                 CAST(is_available AS int) AS is_available
                          FROM dbo.h_CartItems(@cid)`, { cid: P.int(extra.activeCartId) })
            : [];
        extra.myVouchers = await rows(`SELECT voucher_id, promo_code, CAST(is_percentage AS int) AS is_percentage, amount,
                                              CONVERT(varchar(10), expiry_date, 23) AS expiry_date
                                       FROM dbo.h_MyVouchers(@uid) ORDER BY expiry_date`, me);
        // can_cancel / blocked_reason / refund_amount come from h_CancelPreview (mirrors Cancel_Order), not from the page.
        extra.orders = await rows(`SELECT o.order_id, CONVERT(varchar(19), o.order_date, 120) AS order_date, o.zone_name, o.status,
                                          o.number_of_suborders, o.discount_amount, o.total_amount, o.payment_method, o.refunded_amount,
                                          c.can_cancel, c.blocked_reason, c.refund_amount
                                   FROM dbo.My_Order_History(@uid) o
                                   CROSS APPLY dbo.h_CancelPreview(o.order_id) c
                                   ORDER BY o.order_date DESC, o.order_id DESC`, me);
        extra.suborders = await rows(`SELECT o.order_id, s.suborder_id, s.business_id, s.business_name, s.status, s.total_price, s.delivery_fee,
                                             s.delivery_id, s.rider_name,
                                             CONVERT(varchar(19), s.assigned_at, 120) AS assigned_at,
                                             CONVERT(varchar(19), s.picked_up_at, 120) AS picked_up_at,
                                             CONVERT(varchar(19), s.delivered_at, 120) AS delivered_at,
                                             s.expected_delivery_time, s.has_feedback, s.rider_rating
                                      FROM dbo.My_Order_History(@uid) o
                                      CROSS APPLY dbo.h_OrderSubOrders(o.order_id) s`, me);
    }
    return { data: out, extra };
}

/* ------------------------------------------------------------ public routes */
const attempts = new Map(); // simple brake on password guessing
function tooMany(key) {
    const a = attempts.get(key);
    if (!a) return false;
    if (Date.now() - a.t > 10 * 60 * 1000) { attempts.delete(key); return false; }
    return a.n >= 8;
}
const fail = key => { const a = attempts.get(key); attempts.set(key, { n: (a ? a.n : 0) + 1, t: a ? a.t : Date.now() }); };

const LOGIN_FN = { customer: 'CustomerLoginValidation', partner: 'PartnerLoginValidation', rider: 'RiderLoginValidation', admin: 'AdminLoginValidation' };

function startSession(req, user) {
    return new Promise((resolve, reject) => req.session.regenerate(err => {
        if (err) return reject(err);
        req.session.user = user;
        resolve();
    }));
}

app.get('/api/public', wrap(async (req, res) => {
    data(res, { zones: await rows(`SELECT zone_id, zone_name, delivery_fee FROM dbo.h_ZoneList ORDER BY zone_name`) });
}));

app.get('/api/me', wrap(async (req, res) => {
    const today = (await one(`SELECT CONVERT(varchar(10), GETDATE(), 23) AS d`)).d;
    done(res, 0, { user: req.session.user || null, today });
}));

app.post('/api/login', wrap(async (req, res) => {
    const { role, username, password } = req.body || {};
    if (!LOGIN_FN[role] || typeof username !== 'string' || typeof password !== 'string') return done(res, -1);
    const key = `${req.ip}|${String(username).toLowerCase()}`;
    if (tooMany(key)) return done(res, -3, { message: 'Too many wrong attempts. Wait a few minutes and try again.' });
    if (username.length > 30 || password.length > 30) { fail(key); return done(res, -1, { message: 'Wrong username or password. Check both, and make sure the role above is the right one.' }); }
    const r = await one(`SELECT dbo.[${LOGIN_FN[role]}](@u, @p) AS ok`, { u: P.str(username, 30), p: P.pw(password, 30) });
    if (!(r && (r.ok === true || r.ok === 1))) {
        fail(key);
        return done(res, -1, { message: 'Wrong username or password. Check both, and make sure the role above is the right one.' });
    }
    attempts.delete(key);
    const id = (await one(`SELECT dbo.h_GetUserId(@u) AS id`, { u: P.str(username, 30) })).id;
    await startSession(req, { id, role });
    done(res, 0, { user: { id, role } });
}));

app.post('/api/register', wrap(async (req, res) => {
    const b = req.body || {};
    const role = b.role;
    if (!['customer', 'partner', 'rider'].includes(role)) return done(res, -3);
    let firstName = String(b.first_name || '').trim(), lastName = String(b.last_name || '').trim();
    if ((!firstName || !lastName) && b.full_name) {
        const parts = String(b.full_name).trim().split(/\s+/).filter(Boolean);
        if (parts.length >= 2) { firstName = firstName || parts[0]; lastName = lastName || parts.slice(1).join(' '); }
    }
    if (!firstName || !lastName) return done(res, -1);
    const base = {
        first_name: P.str(firstName, 30), middle_name: P.str(null, 30), last_name: P.str(lastName, 30),
        username: P.str(b.username, 30), password: P.pw(b.password, 30), email: P.str(b.email, 100),
        phone: P.chr(b.phone, 11), dob: P.date(b.dob)
    };
    let rc;
    if (role === 'customer') rc = await callProc('Customer_Register', base);
    else if (role === 'partner') rc = await callProc('Partner_Register', base);
    else rc = await callProc('Rider_Register', {
        ...base, vehicle_type: P.str(b.vehicle_type, 30), plate_no: P.str(b.plate_no, 15),
        license_no: P.str(b.license_no, 20), zone_id: P.int(b.zone_id)
    });
    if (rc !== 0) return done(res, rc);
    const id = (await one(`SELECT dbo.h_GetUserId(@u) AS id`, { u: P.str(b.username, 30) })).id;
    await startSession(req, { id, role });
    done(res, 0, { user: { id, role } });
}));

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => { res.clearCookie('5stack.sid'); res.json({ code: 0 }); });
});

app.get('/api/state', needAny, wrap(async (req, res) => {
    const { id, role } = req.session.user;
    const today = (await one(`SELECT CONVERT(varchar(10), GETDATE(), 23) AS d`)).d;
    const s = await buildState(role, id);
    data(res, { today, user: { id, role }, data: s.data, extra: s.extra });
}));

/* ------------------------------------------------------------------- admin */
const A = need('admin');
const bizAction = proc => wrap(async (req, res) => {
    done(res, await callProc(proc, { business_id: P.int(req.body.business_id), admin_id: P.int(uid(req)) }));
});
app.post('/api/admin/business/approve', A, bizAction('Approve_Business'));
app.post('/api/admin/business/reject', A, bizAction('Reject_Business'));
app.post('/api/admin/business/suspend', A, wrap(async (req, res) => {
    done(res, await callProc('Suspend_Business', { business_id: P.int(req.body.business_id), admin_id: P.int(uid(req)), reason: P.str(req.body.reason, 255) }));
}));
app.post('/api/admin/business/reinstate', A, wrap(async (req, res) => {
    done(res, await callProc('Reinstate_Business', { business_id: P.int(req.body.business_id), super_admin_id: P.int(uid(req)) }));
}));
app.post('/api/admin/voucher', A, wrap(async (req, res) => {
    const b = req.body;
    done(res, await callProc('Issue_Voucher', {
        customer_id: P.int(b.customer_id), promo_code: P.str(b.promo_code, 30), is_percentage: P.bit(b.is_percentage),
        amount: P.dec(b.amount), expiry_date: P.date(b.expiry_date), admin_id: P.int(uid(req))
    }));
}));
app.post('/api/admin/blacklist', A, wrap(async (req, res) => {
    done(res, await callProc('Blacklist_Customer', { customer_id: P.int(req.body.customer_id), admin_id: P.int(uid(req)), reason: P.str(req.body.reason, 255) }));
}));
app.post('/api/admin/blacklist/lift', A, wrap(async (req, res) => {
    done(res, await callProc('Lift_Customer_Blacklist', { customer_id: P.int(req.body.customer_id), admin_id: P.int(uid(req)) }));
}));
app.post('/api/admin/zone', A, wrap(async (req, res) => {
    done(res, await callProc('Create_Zone', { zone_name: P.str(req.body.zone_name, 50), delivery_fee: P.dec(req.body.delivery_fee), super_admin_id: P.int(uid(req)) }));
}));
app.post('/api/admin/zone/fee', A, wrap(async (req, res) => {
    done(res, await callProc('Update_Zone_Fee', { zone_id: P.int(req.body.zone_id), new_fee: P.dec(req.body.new_fee), super_admin_id: P.int(uid(req)) }));
}));
app.post('/api/admin/zone/assign', A, wrap(async (req, res) => {
    done(res, await callProc('Assign_Admin_Zone', { admin_id: P.int(req.body.admin_id), zone_id: P.int(req.body.zone_id), super_admin_id: P.int(uid(req)) }));
}));
app.post('/api/admin/create', A, wrap(async (req, res) => {
    const b = req.body;
    let firstName = String(b.first_name || '').trim(), lastName = String(b.last_name || '').trim();
    if ((!firstName || !lastName) && b.full_name) {
        const parts = String(b.full_name).trim().split(/\s+/).filter(Boolean);
        if (parts.length >= 2) { firstName = firstName || parts[0]; lastName = lastName || parts.slice(1).join(' '); }
    }
    if (!firstName || !lastName) return done(res, -1);
    const isSuper = b.role === 'Super Admin';
    done(res, await callProc('Create_Admin', {
        first_name: P.str(firstName, 30), middle_name: P.str(null, 30), last_name: P.str(lastName, 30),
        username: P.str(b.username, 30), password: P.pw(b.password, 30), email: P.str(b.email, 100),
        phone: P.chr(b.phone, 11), dob: P.date(null), role: P.str(b.role, 20),
        zone_id: P.int(isSuper ? null : b.zone_id), super_admin_id: P.int(uid(req))
    }));
}));

// One business profile for the admin Businesses page: allBusinessProfiles + h_BusinessDetails + h_BusinessPhones + BusinessFeedbackOverview.
app.get('/api/admin/business/:id/profile', A, wrap(async (req, res) => {
    const bid = toInt(req.params.id);
    if (!bid) return done(res, -1);
    const profile = (await rows(`SELECT p.business_id, p.business_name, p.business_type, p.zone_name, p.partner_name, p.status,
                                        CONVERT(varchar(5), p.opening_hour, 108) AS opening_hour, CONVERT(varchar(5), p.closing_hour, 108) AS closing_hour,
                                        d.description, d.link_website, d.expected_delivery_time, CAST(d.is_open_now AS int) AS is_open_now,
                                        s.suspension_reason, r.cuisine_type, r.food_category, ph.pharmacy_type
                                 FROM dbo.allBusinessProfiles p
                                 JOIN dbo.h_BusinessDetails(@b) d ON d.business_id = p.business_id
                                 LEFT JOIN dbo.h_SuspendedBusinesses s ON s.business_id = p.business_id
                                 LEFT JOIN dbo.Restaurant r ON r.business_id = p.business_id
                                 LEFT JOIN dbo.Pharmacy ph ON ph.business_id = p.business_id
                                 WHERE p.business_id = @b`, { b: P.int(bid) }))[0];
    if (!profile) return done(res, -1);
    const phones = await rows(`SELECT phone FROM dbo.h_BusinessPhones(@b)`, { b: P.int(bid) });
    const overview = (await rows(`SELECT avg_rating, number_of_feedbacks, five_star, four_star, three_star, two_star, one_star
                                  FROM dbo.BusinessFeedbackOverview(@b)`, { b: P.int(bid) }))[0] || {};
    data(res, { profile, phones, overview });
}));

// Dashboard / zone comparison / revenue / riders / market, all from Milestone 2 functions and views.
app.get('/api/admin/insights', A, wrap(async (req, res) => {
    const { from, to, day } = range(req);
    if (!from || !to || !day) return done(res, -1);
    const p = { f: P.date(from), t: P.date(to), d: P.date(day) };
    data(res, {
        zones: await rows(`SELECT r.zone_id, r.zone_name, r.number_of_orders, r.avg_order_total, r.platform_commission
                           FROM dbo.Zone z CROSS APPLY dbo.ZoneOrderReport(z.zone_id, CAST(@f AS date), CAST(@t AS date)) r
                           ORDER BY r.zone_name`, { f: p.f, t: p.t }),
        businessesPerZone: await rows(`SELECT zone_id, business_count FROM dbo.BusinessesPerZone`),
        daily: await rows(`SELECT zone_name, business_type, number_of_suborders, gross_sales, delivery_fees, platform_commission
                           FROM dbo.Daily_Revenue_Report(CAST(@d AS date)) ORDER BY zone_name, business_type`, { d: p.d }),
        topRiders: await rows(`SELECT rider_rank, rider_id, rider_name, completed_delivery_count
                               FROM dbo.TopRiders(CAST(@f AS date), CAST(@t AS date)) ORDER BY rider_rank, rider_id`, { f: p.f, t: p.t }),
        riderPerf: await rows(`SELECT rider_id, rider_name, zone_name, completed_deliveries, avg_rating FROM dbo.RiderPerformanceSummary ORDER BY completed_deliveries DESC, rider_id`),
        top: await rows(`SELECT product_id, product_name, business_name, business_type, units_sold, total_revenue FROM dbo.TopSellingProducts`)
    });
}));

/* ----------------------------------------------------------------- partner */
const PT = need('partner');
const myBiz = async req => (await one(`SELECT business_id FROM dbo.Business WHERE partner_id = @uid`, { uid: P.int(uid(req)) })) || {};
const myProduct = (req, pid) => exists(
    `SELECT 1 FROM dbo.Product p JOIN dbo.Business b ON b.business_id = p.business_id WHERE p.product_id = @p AND b.partner_id = @uid`,
    { p: P.int(pid), uid: P.int(uid(req)) });

app.post('/api/partner/business', PT, wrap(async (req, res) => {
    const b = req.body, type = b.business_type;
    done(res, await callProc('Register_Business', {
        partner_id: P.int(uid(req)), name: P.str(b.name, 100), description: P.str(b.description, 255),
        link_website: P.str(b.link_website, 255), zone_id: P.int(b.zone_id), opening_hour: P.time(b.opening_hour),
        closing_hour: P.time(b.closing_hour), expected_delivery_time: P.int(b.expected_delivery_time),
        phone: P.chr(b.phone, 11), business_type: P.str(type, 20),
        cuisine_type: P.str(type === 'Restaurant' ? b.cuisine_type : null, 50),
        food_category: P.str(type === 'Restaurant' ? b.food_category : null, 50),
        pharmacy_type: P.str(type === 'Pharmacy' ? b.pharmacy_type : null, 50)
    }));
}));
app.post('/api/partner/business/info', PT, wrap(async (req, res) => {
    const { business_id } = await myBiz(req);
    if (!business_id) return done(res, -3);
    done(res, await callProc('Update_Business_Info', {
        business_id: P.int(business_id), opening_hour: P.time(req.body.opening_hour), closing_hour: P.time(req.body.closing_hour),
        phone: P.chr(null, 11), link_website: P.str(req.body.link_website, 255)
    }));
}));
app.post('/api/partner/business/phone', PT, wrap(async (req, res) => {
    const { business_id } = await myBiz(req);
    if (!business_id) return done(res, -3);
    done(res, await callProc('Update_Business_Info', {
        business_id: P.int(business_id), opening_hour: P.time(null), closing_hour: P.time(null),
        phone: P.chr(req.body.phone, 11), link_website: P.str(null, 255)
    }));
}));
app.post('/api/partner/product', PT, wrap(async (req, res) => {
    const { business_id } = await myBiz(req);
    if (!business_id) return done(res, -3);
    const b = req.body, pid = toInt(b.product_id);
    let available = 1;
    if (pid !== null) {
        if (!(await myProduct(req, pid))) return done(res, -3);
        const cur = await one(`SELECT CAST(is_available AS int) AS a FROM dbo.Product WHERE product_id = @p`, { p: P.int(pid) });
        available = cur ? cur.a : 1;
    }
    done(res, await callProc('Upsert_Product', {
        business_id: P.int(business_id), product_id: P.int(pid), name: P.str(b.name, 100), description: P.str(b.description, 255),
        category: P.str(b.category, 50), price: P.dec(b.price), is_available: P.bit(available)
    }));
}));
app.post('/api/partner/product/toggle', PT, wrap(async (req, res) => {
    if (!(await myProduct(req, req.body.product_id))) return done(res, -3);
    done(res, await callProc('Toggle_Product_Status', { product_id: P.int(req.body.product_id), is_available: P.bit(req.body.is_available) }));
}));
app.post('/api/partner/product/promo', PT, wrap(async (req, res) => {
    if (!(await myProduct(req, req.body.product_id))) return done(res, -3);
    done(res, await callProc('Set_Product_Promotion', { product_id: P.int(req.body.product_id), discount_amount: P.dec(req.body.discount_amount) }));
}));
app.get('/api/partner/performance', PT, wrap(async (req, res) => {
    const { from, to } = range(req);
    const { business_id } = await myBiz(req);
    if (!from || !to) return done(res, -1);
    if (!business_id) return data(res, { sales: [], feedback: {} });
    data(res, {
        sales: await rows(`SELECT product_id, product_name, units_sold, revenue_per_product
                           FROM dbo.BusinessSalesReport(@b, CAST(@f AS date), CAST(@t AS date)) ORDER BY revenue_per_product DESC`,
            { b: P.int(business_id), f: P.date(from), t: P.date(to) }),
        feedback: (await rows(`SELECT avg_rating, number_of_feedbacks, five_star, four_star, three_star, two_star, one_star
                               FROM dbo.BusinessFeedbackOverview(@b)`, { b: P.int(business_id) }))[0] || {}
    });
}));

/* ------------------------------------------------------------------- rider */
const R = need('rider');
const myDelivery = (req, id) => exists(`SELECT 1 FROM dbo.Delivery WHERE delivery_id = @d AND rider_id = @uid`, { d: P.int(id), uid: P.int(uid(req)) });
app.post('/api/rider/availability', R, wrap(async (req, res) => {
    done(res, await callProc('Set_Rider_Availability', { rider_id: P.int(uid(req)), is_available: P.bit(req.body.is_available) }));
}));
app.post('/api/rider/delivery/pickup', R, wrap(async (req, res) => {
    if (!(await myDelivery(req, req.body.delivery_id))) return done(res, -3);
    done(res, await callProc('Mark_Picked_Up', { delivery_id: P.int(req.body.delivery_id) }));
}));
app.post('/api/rider/delivery/deliver', R, wrap(async (req, res) => {
    if (!(await myDelivery(req, req.body.delivery_id))) return done(res, -3);
    done(res, await callProc('Mark_Delivered', { delivery_id: P.int(req.body.delivery_id) }));
}));
app.get('/api/rider/performance', R, wrap(async (req, res) => {
    const { from, to } = range(req);
    if (!from || !to) return done(res, -1);
    const p = { uid: P.int(uid(req)), f: P.date(from), t: P.date(to) };
    data(res, {
        earnings: (await rows(`SELECT completed_deliveries, total_delivery_fees, total_earnings
                               FROM dbo.My_Earnings(@uid, CAST(@f AS date), CAST(@t AS date))`, p))[0] || {},
        rating: (await rows(`SELECT avg_rating, ratings_count, five_star, four_star, three_star, two_star, one_star
                             FROM dbo.My_Rating_Summary(@uid)`, { uid: p.uid }))[0] || {},
        history: await rows(`SELECT delivery_id, order_id, business_name, status,
                                    CONVERT(varchar(19), assigned_at, 120) AS assigned_at,
                                    CONVERT(varchar(19), picked_up_at, 120) AS picked_up_at,
                                    CONVERT(varchar(19), delivered_at, 120) AS delivered_at, tracking_time
                             FROM dbo.My_Delivery_History(@uid, CAST(@f AS date), CAST(@t AS date))
                             ORDER BY assigned_at DESC`, p)
    });
}));

/* ---------------------------------------------------------------- customer */
const C = need('customer');
const ownsCart = (req, id) => exists(`SELECT 1 FROM dbo.Cart WHERE cart_id = @c AND customer_id = @uid`, { c: P.int(id), uid: P.int(uid(req)) });
const ownsOrder = (req, id) => exists(`SELECT 1 FROM dbo.Orders o JOIN dbo.Cart c ON c.cart_id = o.cart_id WHERE o.order_id = @o AND c.customer_id = @uid`, { o: P.int(id), uid: P.int(uid(req)) });
const ownsSub = (req, id) => exists(`SELECT 1 FROM dbo.SubOrder s JOIN dbo.Orders o ON o.order_id = s.order_id JOIN dbo.Cart c ON c.cart_id = o.cart_id
                                     WHERE s.suborder_id = @s AND c.customer_id = @uid`, { s: P.int(id), uid: P.int(uid(req)) });

app.post('/api/customer/address', C, wrap(async (req, res) => {
    done(res, await callProc('Add_Customer_Address', { customer_id: P.int(uid(req)), description: P.str(req.body.description, 150), zone_id: P.int(req.body.zone_id) }));
}));
app.post('/api/customer/address/update', C, wrap(async (req, res) => {
    const a = await one(`SELECT zone_id FROM dbo.Address WHERE address_id = @a AND customer_id = @uid`, { a: P.int(req.body.address_id), uid: P.int(uid(req)) });
    if (!a) return done(res, -3);
    done(res, await callProc('Update_Delete_Customer_Address', {
        customer_id: P.int(uid(req)), address_id: P.int(req.body.address_id), description: P.str(req.body.description, 150),
        zone_id: P.int(req.body.zone_id || a.zone_id), action: P.str('Update', 20)
    }));
}));
app.post('/api/customer/address/delete', C, wrap(async (req, res) => {
    done(res, await callProc('Update_Delete_Customer_Address', {
        customer_id: P.int(uid(req)), address_id: P.int(req.body.address_id), description: P.str(null, 150), zone_id: P.int(null), action: P.str('Delete', 20)
    }));
}));
app.post('/api/customer/address/active', C, wrap(async (req, res) => {
    done(res, await callProc('Change_Active_Address', { customer_id: P.int(uid(req)), new_address_id: P.int(req.body.address_id) }));
}));
app.post('/api/customer/card', C, wrap(async (req, res) => {
    const no = String(req.body.card_no || '').replace(/\s/g, '');
    done(res, await callProc('Add_Card', {
        customer_id: P.int(uid(req)), card_no: P.chr(no, 16), card_holder_name: P.str(req.body.card_holder_name, 100), expiration_date: P.date(req.body.expiration_date)
    }));
}));
app.post('/api/customer/cart', C, wrap(async (req, res) => {
    done(res, await callProc('Create_Cart', { customer_id: P.int(uid(req)) }));
}));
// Remove one of my own saved cards (helper from Team_49_helpers.sql).
app.post('/api/customer/card/delete', C, wrap(async (req, res) => {
    if (!(await exists(`SELECT 1 FROM dbo.Card WHERE card_id = @k AND customer_id = @uid`, { k: P.int(req.body.card_id), uid: P.int(uid(req)) }))) return done(res, -3);
    done(res, await callProc('h_DeleteCard', { customer_id: P.int(uid(req)), card_id: P.int(req.body.card_id) }));
}));
// Discard one of my own empty Active carts (helper from Team_49_helpers.sql).
app.post('/api/customer/cart/discard', C, wrap(async (req, res) => {
    if (!(await ownsCart(req, req.body.cart_id))) return done(res, -3);
    done(res, await callProc('h_DiscardEmptyCart', { customer_id: P.int(uid(req)), cart_id: P.int(req.body.cart_id) }));
}));
app.post('/api/customer/cart/add', C, wrap(async (req, res) => {
    if (!(await ownsCart(req, req.body.cart_id))) return done(res, -3);
    done(res, await callProc('Add_To_Cart', {
        cart_id: P.int(req.body.cart_id), product_id: P.int(req.body.product_id), quantity: P.int(req.body.quantity), notes: P.str(req.body.notes, 255)
    }));
}));
app.post('/api/customer/cart/remove', C, wrap(async (req, res) => {
    if (!(await ownsCart(req, req.body.cart_id))) return done(res, -3);
    done(res, await callProc('Remove_From_Cart', { cart_id: P.int(req.body.cart_id), product_id: P.int(req.body.product_id) }));
}));
// What will I pay, and why? Parts and totals come from h_CartPreviewParts / h_CartPreviewTotals,
// which use the same arithmetic as Checkout_Cart and call Calculate_Voucher_Discount for the voucher.
app.get('/api/customer/cart-preview', C, wrap(async (req, res) => {
    const cart = await one(`SELECT dbo.h_MyActiveCart(@uid) AS cid`, { uid: P.int(uid(req)) });
    const cid = cart ? cart.cid : null;
    if (!cid) return data(res, { parts: [], totals: { items_subtotal: 0, delivery_fees: 0, discount: 0, total: 0 } });
    let v = toInt(req.query.voucher_id);
    if (v !== null && !(await exists(`SELECT 1 FROM dbo.Voucher WHERE voucher_id = @v AND customer_id = @uid`, { v: P.int(v), uid: P.int(uid(req)) }))) v = null;
    const parts = await rows(`SELECT business_id, business_name, zone_name, items_subtotal, delivery_fee
                              FROM dbo.h_CartPreviewParts(@c) ORDER BY business_name`, { c: P.int(cid) });
    const totals = (await rows(`SELECT items_subtotal, delivery_fees, discount, total FROM dbo.h_CartPreviewTotals(@c, @v)`,
        { c: P.int(cid), v: P.int(v) }))[0] || { items_subtotal: 0, delivery_fees: 0, discount: 0, total: 0 };
    data(res, { parts, totals });
}));
app.post('/api/customer/checkout', C, wrap(async (req, res) => {
    const b = req.body;
    if (!(await ownsCart(req, b.cart_id))) return done(res, -3);
    const voucher = toInt(b.voucher_id), card = toInt(b.card_id);
    if (voucher !== null && !(await exists(`SELECT 1 FROM dbo.Voucher WHERE voucher_id = @v AND customer_id = @uid`, { v: P.int(voucher), uid: P.int(uid(req)) }))) return done(res, -3);
    if (card !== null && !(await exists(`SELECT 1 FROM dbo.Card WHERE card_id = @c AND customer_id = @uid`, { c: P.int(card), uid: P.int(uid(req)) }))) return done(res, -3);
    const rc = await callProc('Checkout_Cart', {
        cart_id: P.int(b.cart_id), voucher_id: P.int(voucher), payment_method: P.str(b.payment_method, 20), card_id: P.int(card)
    });
    if (rc !== 0) return done(res, rc);
    const o = await one(`SELECT order_id FROM dbo.Orders WHERE cart_id = @c`, { c: P.int(b.cart_id) });
    done(res, 0, { order_id: o ? o.order_id : null });
}));
app.post('/api/customer/order/cancel', C, wrap(async (req, res) => {
    if (!(await ownsOrder(req, req.body.order_id))) return done(res, -3);
    done(res, await callProc('Cancel_Order', { order_id: P.int(req.body.order_id) }));
}));
app.post('/api/customer/order/reorder', C, wrap(async (req, res) => {
    if (!(await ownsOrder(req, req.body.order_id))) return done(res, -3);
    done(res, await callProc('Reorder', { order_id: P.int(req.body.order_id), address_id: P.int(req.body.address_id) }));
}));
app.post('/api/customer/feedback', C, wrap(async (req, res) => {
    if (!(await ownsSub(req, req.body.suborder_id))) return done(res, -3);
    done(res, await callProc('Submit_Feedback', {
        suborder_id: P.int(req.body.suborder_id), headline: P.str(req.body.headline, 100), description: P.str(req.body.description, 500), rating: P.int(req.body.rating)
    }));
}));
app.post('/api/customer/rate-rider', C, wrap(async (req, res) => {
    if (!(await ownsSub(req, req.body.suborder_id))) return done(res, -3);
    done(res, await callProc('Rate_Rider', { suborder_id: P.int(req.body.suborder_id), rider_rating: P.int(req.body.rider_rating) }));
}));
app.post('/api/customer/favorite', C, wrap(async (req, res) => {
    done(res, await callProc('Toggle_Favorite', { customer_id: P.int(uid(req)), item_id: P.int(req.body.item_id), item_type: P.str(req.body.item_type, 20) }));
}));
// Search by name (Search_Platform) and browse by category (Nearby_Businesses_By_Category).
// Business details reviews: Milestone 2 BusinessFeedbackOverview + h_BusinessReviews helper (with read-only fallback).
app.get('/api/customer/business/:id/reviews', C, wrap(async (req, res) => {
    const bid = toInt(req.params.id);
    if (!bid) return done(res, -1);
    // A customer only sees Active businesses (BR-5): h_DiscoverBusinesses lists exactly those.
    if (!(await exists(`SELECT 1 FROM dbo.h_DiscoverBusinesses(@uid) WHERE business_id = @b`, { uid: P.int(uid(req)), b: P.int(bid) }))) return done(res, -1);
    const products = await rows(`SELECT product_id, product_name, description, category, price, discount_amount, final_price
                                 FROM dbo.h_BusinessProducts(@b) ORDER BY category, product_name`, { b: P.int(bid) });
    const details = (await rows(`SELECT business_id, business_name, description, link_website, zone_name,
                                        CONVERT(varchar(5), opening_hour, 108) AS opening_hour,
                                        CONVERT(varchar(5), closing_hour, 108) AS closing_hour,
                                        CAST(is_open_now AS int) AS is_open_now, expected_delivery_time, status, avg_rating, number_of_ratings
                                 FROM dbo.h_BusinessDetails(@b)`, { b: P.int(bid) }))[0] || null;
    const overview = (await rows(`SELECT avg_rating, number_of_feedbacks, five_star, four_star, three_star, two_star, one_star
                                  FROM dbo.BusinessFeedbackOverview(@b)`, { b: P.int(bid) }))[0] || {};
    let list;
    try {
        list = await rows(`SELECT feedback_id, headline, description, rating, feedback_date, reviewer_name, customer_id
                           FROM dbo.h_BusinessReviews(@b)
                           ORDER BY feedback_date DESC, feedback_id DESC`, { b: P.int(bid) });
    } catch (_) {
        list = await rows(`SELECT f.feedback_id, f.headline, f.description, f.rating,
                                  CONVERT(varchar(19), f.feedback_date, 120) AS feedback_date,
                                  u.first_name + ' ' + LEFT(u.last_name, 1) + '.' AS reviewer_name,
                                  c.customer_id
                           FROM dbo.Feedback f
                           JOIN dbo.SubOrder s ON s.suborder_id = f.suborder_id
                           JOIN dbo.Orders o ON o.order_id = s.order_id
                           JOIN dbo.Cart c ON c.cart_id = o.cart_id
                           JOIN dbo.Users u ON u.user_id = c.customer_id
                           WHERE s.business_id = @b
                           ORDER BY f.feedback_date DESC, f.feedback_id DESC`, { b: P.int(bid) });
    }
    const me = uid(req);
    const reviews = list.map(r => ({
        feedback_id: r.feedback_id,
        headline: r.headline,
        description: r.description,
        rating: r.rating,
        feedback_date: r.feedback_date,
        reviewer_name: r.reviewer_name,
        is_mine: r.customer_id === me
    }));
    data(res, { details, overview, reviews, products });
}));
app.get('/api/customer/search', C, wrap(async (req, res) => {
    const kw = String(req.query.keyword || '').trim().slice(0, 100), cat = String(req.query.category || '').trim().slice(0, 50);
    let ids = null;
    if (kw) {
        ids = (await rows(`SELECT business_id FROM dbo.Search_Platform(@uid, @kw) ORDER BY priority, business_id`, { uid: P.int(uid(req)), kw: P.str(kw, 100) })).map(r => r.business_id);
    }
    if (cat) {
        const a = await one(`SELECT dbo.h_ActiveAddress(@uid) AS a`, { uid: P.int(uid(req)) });
        const near = a && a.a ? (await rows(`SELECT business_id FROM dbo.Nearby_Businesses_By_Category(@a, @c)
                                             ORDER BY same_zone DESC, zone_avg_delivery_time, business_id`, { a: P.int(a.a), c: P.str(cat, 50) })).map(r => r.business_id) : [];
        ids = ids ? ids.filter(i => near.includes(i)) : near;
    }
    data(res, { ids });
}));
// Live suggestions while typing: the same Search_Platform ranking, top 8.
app.get('/api/customer/suggest', C, wrap(async (req, res) => {
    const kw = String(req.query.keyword || '').trim().slice(0, 100);
    if (!kw) return data(res, { items: [] });
    data(res, { items: await rows(`SELECT TOP 8 business_id, business_name, priority FROM dbo.Search_Platform(@uid, @kw)
                                   ORDER BY priority, business_name`, { uid: P.int(uid(req)), kw: P.str(kw, 100) }) });
}));

/* ------------------------------------------------------------- static site */
app.use('/api', (req, res) => res.status(404).json({ code: -1, message: 'Unknown request.' }));
app.use(express.static(path.join(__dirname, 'public'), { etag: false, setHeaders: res => res.set('Cache-Control', 'no-store') }));
app.get(/.*/, (req, res) => { res.set('Cache-Control', 'no-store'); res.sendFile(path.join(__dirname, 'public', 'index.html')); });

async function start() {
    try {
        console.log('Connecting to SQL Server...');
        pool = await sql.connect(config);
        await loadColumns();
        console.log('Connected to SQL Server successfully!');
        app.listen(PORT, () => console.log(`Open the website at http://localhost:${PORT}`));
    } catch (error) {
        console.error('SQL SERVER CONNECTION FAILED:');
        console.error(error);
        console.error('\nCheck DB_SERVER / DB_NAME / DB_DRIVER in your .env file and that the database script was run.');
        process.exit(1);
    }
}
start();