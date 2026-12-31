/**
 * PDF generation utilities using Expo Print.
 * Generates HTML templates for invoices and quotes.
 */
import { InvoiceDetail, QuoteDetail } from '../services/api';

export async function generateInvoicePDF(invoice: InvoiceDetail): Promise<void> {
  try {
    const Print = await import('expo-print');
    const Sharing = await import('expo-sharing');

    const html = buildInvoiceHTML(invoice);
    const { uri } = await Print.printToFileAsync({ html, base64: false });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Facture ${invoice.invoiceNumber}`,
        UTI: 'com.adobe.pdf',
      });
    } else {
      await Print.printAsync({ uri });
    }
  } catch (err) {
    console.error('PDF generation error:', err);
    throw err;
  }
}

export async function generateQuotePDF(quote: QuoteDetail): Promise<void> {
  try {
    const Print = await import('expo-print');
    const Sharing = await import('expo-sharing');

    const html = buildQuoteHTML(quote);
    const { uri } = await Print.printToFileAsync({ html, base64: false });

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Devis ${quote.quoteNumber}`,
        UTI: 'com.adobe.pdf',
      });
    } else {
      await Print.printAsync({ uri });
    }
  } catch (err) {
    console.error('PDF generation error:', err);
    throw err;
  }
}

function buildInvoiceHTML(invoice: InvoiceDetail): string {
  const paidAmount = Number(invoice.paidAmount);
  const outstanding = Number(invoice.totalAmount) - paidAmount;
  const statusLabel: Record<string, string> = {
    DRAFT: 'Brouillon', SENT: 'Envoyée', PARTIALLY_PAID: 'Partiellement payée',
    PAID: 'Payée', OVERDUE: 'En retard', CANCELLED: 'Annulée',
  };

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, sans-serif; color: #1A1A2E; padding: 40px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
  .logo { font-size: 28px; font-weight: bold; color: #0F2D55; }
  .logo span { color: #00B4D8; }
  .invoice-info { text-align: right; }
  .invoice-num { font-size: 20px; font-weight: bold; color: #0F2D55; }
  .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; background: #D1FAE5; color: #10B981; }
  .divider { border: none; border-top: 2px solid #0F2D55; margin: 20px 0; }
  .parties { display: flex; justify-content: space-between; margin-bottom: 30px; }
  .party h3 { font-size: 11px; text-transform: uppercase; color: #6B7280; margin-bottom: 8px; letter-spacing: 0.5px; }
  .party p { font-size: 14px; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
  thead { background: #0F2D55; color: white; }
  th { padding: 10px 12px; text-align: left; font-size: 12px; }
  td { padding: 10px 12px; border-bottom: 1px solid #E5E7EB; font-size: 13px; }
  .totals { margin-left: auto; width: 280px; }
  .total-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
  .total-row.final { font-size: 16px; font-weight: bold; color: #0F2D55; border-top: 2px solid #0F2D55; padding-top: 10px; }
  .outstanding { color: #EF4444; font-weight: bold; }
  .payments { margin-top: 20px; }
  .payments h3 { font-size: 13px; font-weight: 600; margin-bottom: 10px; }
  .payment-item { display: flex; justify-content: space-between; padding: 6px 10px; background: #F4F6F9; border-radius: 6px; margin-bottom: 4px; font-size: 12px; }
  .footer { margin-top: 60px; text-align: center; font-size: 11px; color: #9CA3AF; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">Auto<span>Flow</span> ERP</div>
      <p style="font-size:12px;color:#6B7280;margin-top:4px">Garage automobile</p>
    </div>
    <div class="invoice-info">
      <div class="invoice-num">FACTURE ${invoice.invoiceNumber}</div>
      <div style="font-size:13px;color:#6B7280;margin-top:4px">${new Date(invoice.createdAt).toLocaleDateString('fr-MA')}</div>
      <div class="status-badge" style="margin-top:8px">${statusLabel[invoice.status] || invoice.status}</div>
    </div>
  </div>

  <hr class="divider">

  <div class="parties">
    <div class="party">
      <h3>Garage</h3>
      <p><strong>AutoFlow ERP</strong><br>Casablanca, Maroc<br>contact@autoflow.ma</p>
    </div>
    <div class="party" style="text-align:right">
      <h3>Client</h3>
      <p><strong>${invoice.client.firstName} ${invoice.client.lastName}</strong><br>${invoice.client.phone}</p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:right">Quantité</th>
        <th style="text-align:right">Prix unitaire</th>
        <th style="text-align:right">Total HT</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Pièces détachées — ${invoice.repair.vehicle.brand} ${invoice.repair.vehicle.model} (${invoice.repair.vehicle.licensePlate})</td>
        <td style="text-align:right">—</td>
        <td style="text-align:right">—</td>
        <td style="text-align:right">${Number(invoice.subtotal).toLocaleString('fr-MA')} DH</td>
      </tr>
      <tr>
        <td>Main-d'œuvre — Ordre ${invoice.repair.orderNumber}</td>
        <td style="text-align:right">—</td>
        <td style="text-align:right">—</td>
        <td style="text-align:right">Inclus</td>
      </tr>
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row"><span>Sous-total HT</span><span>${Number(invoice.subtotal).toLocaleString('fr-MA')} DH</span></div>
    <div class="total-row"><span>TVA (${invoice.taxRate}%)</span><span>${Number(invoice.taxAmount).toLocaleString('fr-MA')} DH</span></div>
    ${Number(invoice.discount) > 0 ? `<div class="total-row"><span>Remise</span><span>-${Number(invoice.discount).toLocaleString('fr-MA')} DH</span></div>` : ''}
    <div class="total-row final"><span>Total TTC</span><span>${Number(invoice.totalAmount).toLocaleString('fr-MA')} DH</span></div>
    <div class="total-row" style="color:#10B981"><span>Montant payé</span><span>${paidAmount.toLocaleString('fr-MA')} DH</span></div>
    ${outstanding > 0 ? `<div class="total-row outstanding"><span>Reste à payer</span><span>${outstanding.toLocaleString('fr-MA')} DH</span></div>` : ''}
  </div>

  ${invoice.payments.length > 0 ? `
  <div class="payments">
    <h3>Historique des paiements</h3>
    ${invoice.payments.map(p => `
      <div class="payment-item">
        <span>${new Date(p.paidAt).toLocaleDateString('fr-MA')}</span>
        <span>${p.mode}</span>
        <span style="font-weight:600;color:#10B981">${Number(p.amount).toLocaleString('fr-MA')} DH</span>
      </div>
    `).join('')}
  </div>` : ''}

  <div class="footer">
    <p>AutoFlow ERP — Merci pour votre confiance</p>
    <p style="margin-top:4px">Document généré le ${new Date().toLocaleDateString('fr-MA')}</p>
  </div>
</body>
</html>`;
}

function buildQuoteHTML(quote: QuoteDetail): string {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, sans-serif; color: #1A1A2E; padding: 40px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
  .logo { font-size: 28px; font-weight: bold; color: #0F2D55; }
  .logo span { color: #00B4D8; }
  .quote-num { font-size: 20px; font-weight: bold; color: #0F2D55; }
  .divider { border: none; border-top: 2px solid #0F2D55; margin: 20px 0; }
  table { width: 100%; border-collapse: collapse; margin: 20px 0; }
  thead { background: #0F2D55; color: white; }
  th { padding: 10px 12px; text-align: left; font-size: 12px; }
  td { padding: 10px 12px; border-bottom: 1px solid #E5E7EB; font-size: 13px; }
  .totals { margin-left: auto; width: 280px; }
  .total-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
  .total-row.final { font-size: 16px; font-weight: bold; color: #0F2D55; border-top: 2px solid #0F2D55; padding-top: 10px; }
  .validity { background: #EDE9FE; padding: 12px; border-radius: 8px; margin-top: 20px; font-size: 12px; color: #8B5CF6; }
  .footer { margin-top: 60px; text-align: center; font-size: 11px; color: #9CA3AF; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">Auto<span>Flow</span> ERP</div>
      <p style="font-size:12px;color:#6B7280;margin-top:4px">Garage automobile</p>
    </div>
    <div>
      <div class="quote-num">DEVIS ${quote.quoteNumber}</div>
      <div style="font-size:13px;color:#6B7280;margin-top:4px">Date : ${new Date(quote.createdAt).toLocaleDateString('fr-MA')}</div>
      ${quote.validUntil ? `<div style="font-size:13px;color:#EF4444;margin-top:2px">Valable jusqu'au ${new Date(quote.validUntil).toLocaleDateString('fr-MA')}</div>` : ''}
    </div>
  </div>

  <hr class="divider">

  <div style="margin-bottom:20px">
    <strong>Véhicule :</strong> ${quote.repair.vehicle.brand} ${quote.repair.vehicle.model} — ${quote.repair.vehicle.licensePlate}<br>
    ${quote.repair.vehicle.client ? `<strong>Client :</strong> ${quote.repair.vehicle.client.firstName} ${quote.repair.vehicle.client.lastName}` : ''}
  </div>

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:right">Qté</th>
        <th style="text-align:right">Prix unitaire</th>
        <th style="text-align:right">Remise</th>
        <th style="text-align:right">Total</th>
      </tr>
    </thead>
    <tbody>
      ${quote.lines.map(line => `
        <tr>
          <td>${line.description}${line.part ? ` <span style="color:#9CA3AF;font-size:11px">(${line.part.name})</span>` : ''}</td>
          <td style="text-align:right">${Number(line.quantity)}</td>
          <td style="text-align:right">${Number(line.unitPrice).toLocaleString('fr-MA')} DH</td>
          <td style="text-align:right">${Number(line.discount) > 0 ? Number(line.discount) + '%' : '—'}</td>
          <td style="text-align:right">${Number(line.totalPrice).toLocaleString('fr-MA')} DH</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row"><span>Sous-total HT</span><span>${Number(quote.subtotal).toLocaleString('fr-MA')} DH</span></div>
    <div class="total-row"><span>TVA (${quote.taxRate}%)</span><span>${Number(quote.taxAmount).toLocaleString('fr-MA')} DH</span></div>
    ${Number(quote.discount) > 0 ? `<div class="total-row"><span>Remise globale</span><span>-${Number(quote.discount).toLocaleString('fr-MA')} DH</span></div>` : ''}
    <div class="total-row final"><span>Total TTC</span><span>${Number(quote.totalAmount).toLocaleString('fr-MA')} DH</span></div>
  </div>

  <div class="validity">
    ⏱ Ce devis est soumis à votre acceptation. Les prix sont valables sous réserve de disponibilité des pièces.
  </div>

  <div class="footer">
    <p>AutoFlow ERP — Pour accepter ce devis, contactez votre garage ou utilisez l'application</p>
    <p style="margin-top:4px">Document généré le ${new Date().toLocaleDateString('fr-MA')}</p>
  </div>
</body>
</html>`;
}
