/*
 * Team 49 — Additional SQL Helper Functions (Milestone 3)
 * ----------------------------------------------------------------------------
 * Run this script AFTER database/MS3_Database_Solution_1.sql and
 * database/seed_data.sql.
 *
 * Adds:
 *   dbo.h_BusinessReviews(@business_id)
 *     Returns customer reviews (headline, description, rating, date, masked
 *     reviewer name) for a given business, used on the customer Business
 *     Details page alongside Milestone 2's BusinessFeedbackOverview.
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
