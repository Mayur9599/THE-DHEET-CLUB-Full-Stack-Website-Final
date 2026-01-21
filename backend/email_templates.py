"""
Email templates for THE DHEET CLUB
Order notifications, tracking updates, and abandoned cart recovery
"""

# Default logo - will be fetched from database at runtime
DEFAULT_LOGO = "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png"
BRAND_NAME = "THE DHEET CLUB"

# Base email template - logo_url is passed dynamically
def base_template(content: str, preview_text: str = "", logo_url: str = None) -> str:
    # Use provided logo_url or fall back to default
    brand_logo = logo_url or DEFAULT_LOGO
    
    return f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>{BRAND_NAME}</title>
    <!--[if mso]>
    <style type="text/css">
        body, table, td {{font-family: Arial, Helvetica, sans-serif !important;}}
    </style>
    <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #EDE9E2; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
    <!-- Preview text -->
    <div style="display: none; max-height: 0; overflow: hidden;">
        {preview_text}
    </div>
    
    <!-- Email container -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #EDE9E2;">
        <tr>
            <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="100%" max-width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #0E0E0E; max-width: 600px;">
                    <!-- Header -->
                    <tr>
                        <td align="center" style="padding: 40px 40px 30px;">
                            <img src="{brand_logo}" alt="{BRAND_NAME}" width="150" style="display: block; max-width: 150px; height: auto;">
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 0 40px 40px; color: #EDE9E2;">
                            {content}
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 30px 40px; border-top: 1px solid rgba(122, 122, 122, 0.3); text-align: center;">
                            <p style="margin: 0 0 15px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 2px;">
                                Silent by design. Dheet by nature.
                            </p>
                            <p style="margin: 0; font-size: 11px; color: #7A7A7A;">
                                © 2026 {BRAND_NAME}. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""


def order_confirmation_email(order: dict, items: list, logo_url: str = None) -> tuple:
    """Generate order confirmation email"""
    subject = f"Order Confirmed - #{order['id'][:8].upper()}"
    
    items_html = ""
    for item in items:
        items_html += f"""
        <tr>
            <td style="padding: 15px 0; border-bottom: 1px solid rgba(122, 122, 122, 0.2);">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                    <tr>
                        <td width="80" style="vertical-align: top;">
                            <img src="{item.get('image', '')}" alt="{item.get('name', 'Product')}" width="70" style="display: block; background: #CFC6B8;">
                        </td>
                        <td style="vertical-align: top; padding-left: 15px;">
                            <p style="margin: 0 0 5px; font-weight: bold; font-size: 14px; text-transform: uppercase;">{item.get('name', 'Product')}</p>
                            <p style="margin: 0; font-size: 12px; color: #7A7A7A;">Size: {item.get('size', '-')} | Qty: {item.get('quantity', 1)}</p>
                        </td>
                        <td width="80" style="vertical-align: top; text-align: right;">
                            <p style="margin: 0; font-weight: bold;">₹{item.get('price', 0) * item.get('quantity', 1)}</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        """
    
    content = f"""
    <h1 style="margin: 0 0 10px; font-size: 28px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">
        Order Confirmed
    </h1>
    <p style="margin: 0 0 30px; font-size: 14px; color: #7A7A7A;">
        Thank you for your order. We're getting it ready!
    </p>
    
    <!-- Order ID -->
    <div style="background: rgba(122, 122, 122, 0.1); padding: 20px; margin-bottom: 30px;">
        <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Order ID</p>
        <p style="margin: 0; font-size: 18px; font-weight: bold; letter-spacing: 2px;">#{order['id'][:8].upper()}</p>
    </div>
    
    <!-- Items -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 30px;">
        {items_html}
    </table>
    
    <!-- Totals -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 30px;">
        <tr>
            <td style="padding: 10px 0; font-size: 14px; color: #7A7A7A;">Subtotal</td>
            <td style="padding: 10px 0; font-size: 14px; text-align: right;">₹{order.get('subtotal', order.get('total_amount', 0))}</td>
        </tr>
        {f'<tr><td style="padding: 10px 0; font-size: 14px; color: #22c55e;">Discount ({order.get("coupon_code", "")})</td><td style="padding: 10px 0; font-size: 14px; text-align: right; color: #22c55e;">-₹{order.get("discount_amount", 0)}</td></tr>' if order.get('discount_amount', 0) > 0 else ''}
        <tr>
            <td style="padding: 10px 0; font-size: 14px; color: #7A7A7A;">Shipping</td>
            <td style="padding: 10px 0; font-size: 14px; text-align: right;">Free</td>
        </tr>
        <tr>
            <td style="padding: 15px 0; font-size: 18px; font-weight: bold; border-top: 1px solid rgba(122, 122, 122, 0.3);">Total</td>
            <td style="padding: 15px 0; font-size: 18px; font-weight: bold; text-align: right; border-top: 1px solid rgba(122, 122, 122, 0.3);">₹{order.get('total_amount', 0)}</td>
        </tr>
    </table>
    
    <!-- Shipping Address -->
    <div style="margin-bottom: 30px;">
        <p style="margin: 0 0 10px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Shipping To</p>
        <p style="margin: 0; font-size: 14px; line-height: 1.6;">
            {order.get('address', {}).get('full_name', '')}<br>
            {order.get('address', {}).get('address_line1', '')}<br>
            {order.get('address', {}).get('address_line2', '') + '<br>' if order.get('address', {}).get('address_line2') else ''}
            {order.get('address', {}).get('city', '')}, {order.get('address', {}).get('state', '')} {order.get('address', {}).get('pincode', '')}<br>
            Phone: {order.get('address', {}).get('phone', '')}
        </p>
    </div>
    
    <!-- CTA -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <tr>
            <td align="center">
                <a href="https://page-builder-117.preview.emergentagent.com/track/{order['id']}" 
                   style="display: inline-block; background: #EDE9E2; color: #0E0E0E; padding: 15px 40px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; text-decoration: none;">
                    Track Order
                </a>
            </td>
        </tr>
    </table>
    """
    
    preview = f"Order #{order['id'][:8].upper()} confirmed! Thank you for shopping with {BRAND_NAME}."
    return subject, base_template(content, preview, logo_url)


def order_shipped_email(order: dict, tracking_number: str, courier: str, logo_url: str = None) -> tuple:
    """Generate order shipped email"""
    subject = f"Your Order Has Shipped - #{order['id'][:8].upper()}"
    
    # Get delivery partner tracking URL
    tracking_url = f"https://page-builder-117.preview.emergentagent.com/track/{order['id']}"
    
    content = f"""
    <h1 style="margin: 0 0 10px; font-size: 28px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">
        Order Shipped
    </h1>
    <p style="margin: 0 0 30px; font-size: 14px; color: #7A7A7A;">
        Your order is on its way! Here's your tracking information.
    </p>
    
    <!-- Tracking Info -->
    <div style="background: rgba(122, 122, 122, 0.1); padding: 25px; margin-bottom: 30px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
                <td width="50%">
                    <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Order ID</p>
                    <p style="margin: 0; font-size: 16px; font-weight: bold;">#{order['id'][:8].upper()}</p>
                </td>
                <td width="50%">
                    <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Courier</p>
                    <p style="margin: 0; font-size: 16px; font-weight: bold;">{courier or 'Standard Delivery'}</p>
                </td>
            </tr>
            <tr>
                <td colspan="2" style="padding-top: 20px;">
                    <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Tracking Number</p>
                    <p style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 2px;">{tracking_number or 'Processing'}</p>
                </td>
            </tr>
        </table>
    </div>
    
    <!-- Expected Delivery -->
    <div style="text-align: center; margin-bottom: 30px;">
        <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Expected Delivery</p>
        <p style="margin: 0; font-size: 18px; font-weight: bold;">5-7 Business Days</p>
    </div>
    
    <!-- CTA -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <tr>
            <td align="center">
                <a href="{tracking_url}" 
                   style="display: inline-block; background: #EDE9E2; color: #0E0E0E; padding: 15px 40px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; text-decoration: none;">
                    Track Shipment
                </a>
            </td>
        </tr>
    </table>
    """
    
    preview = f"Your order #{order['id'][:8].upper()} has shipped! Track with {courier}: {tracking_number}"
    return subject, base_template(content, preview, logo_url)


def order_delivered_email(order: dict, logo_url: str = None) -> tuple:
    """Generate order delivered email"""
    subject = f"Order Delivered - #{order['id'][:8].upper()}"
    
    content = f"""
    <h1 style="margin: 0 0 10px; font-size: 28px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">
        Order Delivered
    </h1>
    <p style="margin: 0 0 30px; font-size: 14px; color: #7A7A7A;">
        Your order has been delivered. We hope you love your new gear!
    </p>
    
    <!-- Order Info -->
    <div style="background: rgba(122, 122, 122, 0.1); padding: 25px; margin-bottom: 30px; text-align: center;">
        <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Order ID</p>
        <p style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 2px;">#{order['id'][:8].upper()}</p>
    </div>
    
    <!-- Message -->
    <div style="text-align: center; margin-bottom: 30px;">
        <p style="margin: 0 0 20px; font-size: 16px; line-height: 1.6;">
            Thanks for being part of the club.<br>
            <strong>No validation required.</strong>
        </p>
    </div>
    
    <!-- CTA -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <tr>
            <td align="center">
                <a href="https://page-builder-117.preview.emergentagent.com/shop" 
                   style="display: inline-block; background: #EDE9E2; color: #0E0E0E; padding: 15px 40px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; text-decoration: none;">
                    Shop More
                </a>
            </td>
        </tr>
    </table>
    """
    
    preview = f"Your order #{order['id'][:8].upper()} has been delivered! Thanks for shopping with {BRAND_NAME}."
    return subject, base_template(content, preview, logo_url)


def abandoned_cart_email(user: dict, cart_items: list, recovery_settings: dict, logo_url: str = None) -> tuple:
    """Generate abandoned cart recovery email"""
    is_reminder = recovery_settings.get('is_24hr_email', False)
    coupon = recovery_settings.get('coupon')
    
    if is_reminder:
        subject = "Still thinking about it? Your cart misses you"
        heading = "Your Cart Is Waiting"
        subheading = "These items are still reserved for you. Don't let them slip away."
    else:
        subject = "You left something behind..."
        heading = "Forgot Something?"
        subheading = "Your cart is still waiting. Complete your order before it's gone."
    
    items_html = ""
    total = 0
    for item in cart_items:
        price = item.get('price', 0) * item.get('quantity', 1)
        total += price
        items_html += f"""
        <tr>
            <td style="padding: 15px 0; border-bottom: 1px solid rgba(122, 122, 122, 0.2);">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                    <tr>
                        <td width="80" style="vertical-align: top;">
                            <img src="{item.get('image', '')}" alt="{item.get('name', 'Product')}" width="70" style="display: block; background: #CFC6B8;">
                        </td>
                        <td style="vertical-align: top; padding-left: 15px;">
                            <p style="margin: 0 0 5px; font-weight: bold; font-size: 14px; text-transform: uppercase;">{item.get('name', 'Product')}</p>
                            <p style="margin: 0; font-size: 12px; color: #7A7A7A;">Size: {item.get('size', '-')} | Qty: {item.get('quantity', 1)}</p>
                        </td>
                        <td width="80" style="vertical-align: top; text-align: right;">
                            <p style="margin: 0; font-weight: bold;">₹{price}</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        """
    
    coupon_html = ""
    if coupon:
        coupon_html = f"""
        <div style="background: rgba(34, 197, 94, 0.1); border: 1px dashed rgba(34, 197, 94, 0.5); padding: 20px; margin-bottom: 30px; text-align: center;">
            <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Special Offer For You</p>
            <p style="margin: 0 0 10px; font-size: 24px; font-weight: bold; color: #22c55e;">{coupon.get('code', '')}</p>
            <p style="margin: 0; font-size: 14px; color: #EDE9E2;">
                {f"{coupon.get('discount_value')}% OFF" if coupon.get('discount_type') == 'percentage' else f"₹{coupon.get('discount_value')} OFF"}
                {f" (Min order ₹{coupon.get('min_cart_value')})" if coupon.get('min_cart_value') else ''}
            </p>
        </div>
        """
    
    content = f"""
    <h1 style="margin: 0 0 10px; font-size: 28px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">
        {heading}
    </h1>
    <p style="margin: 0 0 30px; font-size: 14px; color: #7A7A7A;">
        {subheading}
    </p>
    
    <!-- Cart Items -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 20px;">
        {items_html}
    </table>
    
    <!-- Total -->
    <div style="text-align: right; margin-bottom: 30px; padding-top: 15px; border-top: 1px solid rgba(122, 122, 122, 0.3);">
        <p style="margin: 0; font-size: 18px; font-weight: bold;">Cart Total: ₹{total}</p>
    </div>
    
    {coupon_html}
    
    <!-- CTA -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <tr>
            <td align="center">
                <a href="https://page-builder-117.preview.emergentagent.com/cart" 
                   style="display: inline-block; background: #EDE9E2; color: #0E0E0E; padding: 15px 40px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; text-decoration: none;">
                    Complete Your Order
                </a>
            </td>
        </tr>
    </table>
    
    <p style="margin: 30px 0 0; font-size: 12px; color: #7A7A7A; text-align: center;">
        Limited stock. Once it's gone, it's gone.
    </p>
    """
    
    preview = f"Your cart with {len(cart_items)} item(s) is waiting! Complete your order at {BRAND_NAME}."
    return subject, base_template(content, preview, logo_url)


def order_status_update_email(order: dict, new_status: str, custom_message: str = None, logo_url: str = None) -> tuple:
    """Generate generic order status update email"""
    status_messages = {
        'confirmed': ('Order Confirmed', 'Your order has been confirmed and is being processed.'),
        'processing': ('Order Processing', 'We\'re preparing your order for shipment.'),
        'shipped': ('Order Shipped', 'Your order is on its way!'),
        'out_for_delivery': ('Out for Delivery', 'Your order is out for delivery today!'),
        'delivered': ('Order Delivered', 'Your order has been delivered.'),
        'cancelled': ('Order Cancelled', 'Your order has been cancelled.'),
        'returned': ('Return Processed', 'Your return has been processed.'),
        'refunded': ('Refund Initiated', 'Your refund has been initiated.')
    }
    
    title, message = status_messages.get(new_status, ('Order Update', 'Your order status has been updated.'))
    if custom_message:
        message = custom_message
    
    subject = f"{title} - #{order['id'][:8].upper()}"
    
    content = f"""
    <h1 style="margin: 0 0 10px; font-size: 28px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">
        {title}
    </h1>
    <p style="margin: 0 0 30px; font-size: 14px; color: #7A7A7A;">
        {message}
    </p>
    
    <!-- Order Info -->
    <div style="background: rgba(122, 122, 122, 0.1); padding: 25px; margin-bottom: 30px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
                <td width="50%">
                    <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Order ID</p>
                    <p style="margin: 0; font-size: 16px; font-weight: bold;">#{order['id'][:8].upper()}</p>
                </td>
                <td width="50%">
                    <p style="margin: 0 0 5px; font-size: 11px; color: #7A7A7A; text-transform: uppercase; letter-spacing: 1px;">Status</p>
                    <p style="margin: 0; font-size: 16px; font-weight: bold; text-transform: uppercase;">{new_status.replace('_', ' ')}</p>
                </td>
            </tr>
        </table>
    </div>
    
    <!-- CTA -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <tr>
            <td align="center">
                <a href="https://page-builder-117.preview.emergentagent.com/track/{order['id']}" 
                   style="display: inline-block; background: #EDE9E2; color: #0E0E0E; padding: 15px 40px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; text-decoration: none;">
                    View Order
                </a>
            </td>
        </tr>
    </table>
    """
    
    preview = f"Order #{order['id'][:8].upper()} - {title}"
    return subject, base_template(content, preview, logo_url)
