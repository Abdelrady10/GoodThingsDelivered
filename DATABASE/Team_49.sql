/*
 * Team 49 - our own SQL helpers (Milestone 3)
 * ----------------------------------------------------------------------------
 * Run order: 1) DATABASE/MS3_Database_Solution_1.sql   (given database script)
 *            2) DATABASE/seed_data.sql                  (given seed data)
 *            3) DATABASE/Team_49.sql                    (this file, it can be run again safely)
 * The website needs this file: the customer and admin pages call these helpers.
 *
 * Adds:
 *   h_BusinessReviews, h_DiscardEmptyCart, h_DeleteCard
 *   h_DiscoverBusinesses, h_MyFavoriteBusinesses, h_MyFavoriteProducts, h_ProductCategories
 *   h_CancelPreview, h_CartPreviewParts, h_CartPreviewTotals
 *   h_BlacklistableCustomers  (admin Blacklist page: only customers this admin may blacklist, BR-3)
 */
CREATE OR ALTER FUNCTION dbo.h_BusinessReviews (@business_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT f.feedback_id,
           f.headline,
           f.description,
           f.rating,
           CONVERT(varchar(19), f.feedback_date, 120) AS feedback_date,
           u.first_name + ' ' + LEFT(u.last_name, 1) + '.' AS reviewer_name,
           c.customer_id
    FROM dbo.Feedback f
    JOIN dbo.SubOrder s ON s.suborder_id = f.suborder_id
    JOIN dbo.Orders o   ON o.order_id = s.order_id
    JOIN dbo.Cart c     ON c.cart_id = o.cart_id
    JOIN dbo.Users u    ON u.user_id = c.customer_id
    WHERE s.business_id = @business_id
);
GO

CREATE OR ALTER PROCEDURE dbo.h_DiscardEmptyCart @customer_id INT, @cart_id INT
AS
BEGIN
    DECLARE @owner INT, @status VARCHAR(20);

    SELECT @owner = customer_id, @status = status FROM dbo.Cart WHERE cart_id = @cart_id;
    IF @owner IS NULL RETURN -1;
    IF @owner <> @customer_id RETURN -3;
    IF @status <> 'Active'
       OR EXISTS (SELECT 1 FROM dbo.CartItem WHERE cart_id = @cart_id)
       OR EXISTS (SELECT 1 FROM dbo.Orders WHERE cart_id = @cart_id)
        RETURN -4;

    DELETE FROM dbo.Cart WHERE cart_id = @cart_id;
    RETURN 0;
END;
GO

CREATE OR ALTER PROCEDURE dbo.h_DeleteCard @customer_id INT, @card_id INT
AS
BEGIN
    DECLARE @owner INT;

    SELECT @owner = customer_id FROM dbo.Card WHERE card_id = @card_id;
    IF @owner IS NULL RETURN -1;
    IF @owner <> @customer_id RETURN -3;
    IF EXISTS (SELECT 1 FROM dbo.Payment WHERE card_id = @card_id) RETURN -4;

    DELETE FROM dbo.Card WHERE card_id = @card_id;
    RETURN 0;
END;
GO

/* ========================================================================== */
/* Customer component (3.5 and 3.6)                                           */
/* ========================================================================== */

-- Active businesses for the customer's Discover page: type, category fields,
-- open now (BR-6, through the given h_IsBusinessOpen), rating, and whether the
-- business is in the zone of the customer's active address (BR-8).
CREATE OR ALTER FUNCTION dbo.h_DiscoverBusinesses (@customer_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT b.business_id,
           b.name AS business_name,
           CASE WHEN r.business_id IS NOT NULL THEN 'Restaurant' ELSE 'Pharmacy' END AS business_type,
           r.cuisine_type,
           r.food_category,
           ph.pharmacy_type,
           b.description,
           b.link_website,
           b.zone_id,
           z.zone_name,
           CONVERT(varchar(5), b.opening_hour, 108) AS opening_hour,
           CONVERT(varchar(5), b.closing_hour, 108) AS closing_hour,
           CAST(dbo.h_IsBusinessOpen(b.opening_hour, b.closing_hour, CAST(GETDATE() AS time)) AS int) AS is_open_now,
           b.expected_delivery_time,
           rs.avg_rating,
           ISNULL(rs.ratings_count, 0) AS ratings_count,
           CAST(CASE WHEN a.zone_id = b.zone_id THEN 1 ELSE 0 END AS int) AS same_zone
    FROM dbo.Business b
    INNER JOIN dbo.Zone z ON z.zone_id = b.zone_id
    LEFT JOIN dbo.Restaurant r ON r.business_id = b.business_id
    LEFT JOIN dbo.Pharmacy ph ON ph.business_id = b.business_id
    LEFT JOIN dbo.BusinessRatingsSummary rs ON rs.business_id = b.business_id
    LEFT JOIN dbo.Address a ON a.customer_id = @customer_id AND a.is_active = 1
    WHERE b.status = 'Active'
);
GO

-- My favorite businesses (is_active = 0 when the business is no longer Active).
CREATE OR ALTER FUNCTION dbo.h_MyFavoriteBusinesses (@customer_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT b.business_id,
           b.name AS business_name,
           rs.avg_rating,
           CAST(CASE WHEN b.status = 'Active' THEN 1 ELSE 0 END AS int) AS is_active
    FROM dbo.Favorite_Business fb
    INNER JOIN dbo.Business b ON b.business_id = fb.business_id
    LEFT JOIN dbo.BusinessRatingsSummary rs ON rs.business_id = b.business_id
    WHERE fb.customer_id = @customer_id
);
GO

-- My favorite products: Milestone 2 My_Favorites plus the effective price (BR-7).
CREATE OR ALTER FUNCTION dbo.h_MyFavoriteProducts (@customer_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT f.product_id,
           f.product_name,
           f.business_name,
           CAST(f.is_orderable AS int) AS is_orderable,
           p.price AS price,
           p.price - p.discount_amount AS final_price
    FROM dbo.My_Favorites(@customer_id) f
    INNER JOIN dbo.Product p ON p.product_id = f.product_id
);
GO

-- Categories a customer can browse: available products of Active businesses (BR-5).
CREATE OR ALTER FUNCTION dbo.h_ProductCategories ()
RETURNS TABLE
AS
RETURN
(
    SELECT DISTINCT p.category
    FROM dbo.Product p
    INNER JOIN dbo.Business b ON b.business_id = p.business_id
    WHERE p.is_available = 1 AND b.status = 'Active'
);
GO

-- Can this order be cancelled, and how much will be refunded (BR-14)?
-- Mirrors the checks of Cancel_Order so the page never decides this itself.
-- blocked_reason: NULL (can cancel), 'Cancelled', 'Delivered' or 'Picked Up'.
CREATE OR ALTER FUNCTION dbo.h_CancelPreview (@order_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT o.order_id,
           x.can_cancel,
           CASE WHEN o.status = 'Cancelled' THEN 'Cancelled'
                WHEN o.status = 'Delivered' THEN 'Delivered'
                WHEN x.picked = 1 THEN 'Picked Up'
                ELSE NULL END AS blocked_reason,
           CASE WHEN x.can_cancel = 1 THEN ISNULL(p.amount - p.refunded_amount, 0) ELSE 0 END AS refund_amount
    FROM dbo.Orders o
    LEFT JOIN dbo.Payment p ON p.order_id = o.order_id
    CROSS APPLY (SELECT CASE WHEN EXISTS (SELECT 1 FROM dbo.SubOrder s
                                          WHERE s.order_id = o.order_id
                                            AND s.status IN ('Picked Up', 'Delivered'))
                             THEN 1 ELSE 0 END AS picked) pk
    CROSS APPLY (SELECT pk.picked AS picked,
                        CAST(CASE WHEN o.status = 'Cancelled' OR pk.picked = 1 THEN 0 ELSE 1 END AS int) AS can_cancel) x
    WHERE o.order_id = @order_id
);
GO

-- Cart preview, one row per business: items subtotal and the delivery fee of the
-- cart address zone (BR-9). Same arithmetic as Checkout_Cart.
CREATE OR ALTER FUNCTION dbo.h_CartPreviewParts (@cart_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT b.business_id,
           b.name AS business_name,
           z.zone_name,
           SUM(ci.quantity * (p.price - p.discount_amount)) AS items_subtotal,
           z.delivery_fee AS delivery_fee
    FROM dbo.Cart c
    INNER JOIN dbo.CartItem ci ON ci.cart_id = c.cart_id
    INNER JOIN dbo.Product p ON p.product_id = ci.product_id
    INNER JOIN dbo.Business b ON b.business_id = p.business_id
    INNER JOIN dbo.Address a ON a.address_id = c.address_id
    INNER JOIN dbo.Zone z ON z.zone_id = a.zone_id
    WHERE c.cart_id = @cart_id
    GROUP BY b.business_id, b.name, z.zone_name, z.delivery_fee
);
GO

-- Cart preview totals (always one row). The voucher discount comes from the
-- Milestone 2 function Calculate_Voucher_Discount; a negative code means no discount.
CREATE OR ALTER FUNCTION dbo.h_CartPreviewTotals (@cart_id INT, @voucher_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT t.items_subtotal,
           t.delivery_fees,
           d.discount,
           t.items_subtotal + t.delivery_fees - d.discount AS total
    FROM (SELECT CAST(ISNULL(SUM(items_subtotal), 0) AS decimal(10,2)) AS items_subtotal,
                 CAST(ISNULL(SUM(delivery_fee), 0) AS decimal(10,2)) AS delivery_fees
          FROM dbo.h_CartPreviewParts(@cart_id)) t
    CROSS APPLY (SELECT CAST(CASE WHEN dbo.Calculate_Voucher_Discount(@voucher_id, t.items_subtotal) > 0
                                  THEN dbo.Calculate_Voucher_Discount(@voucher_id, t.items_subtotal)
                                  ELSE 0 END AS decimal(10,2)) AS discount) d
);
GO

/* ========================================================================== */
/* Admin component (3.2f)                                                     */
/* ========================================================================== */

-- Active customers that this admin may blacklist (BR-3): a Super Admin can blacklist anyone,
-- a Zone Admin only customers with at least one address in their zone. It reuses the given
-- function h_AdminCanManageCustomer, the same check that Blacklist_Customer makes.
CREATE OR ALTER FUNCTION dbo.h_BlacklistableCustomers (@admin_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT c.customer_id,
           c.customer_name,
           c.username,
           c.active_zone
    FROM dbo.h_CustomerList c
    WHERE c.account_status = 'Active'
      AND dbo.h_AdminCanManageCustomer(@admin_id, c.customer_id) = 1
);
GO
