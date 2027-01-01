import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle,
  XCircle,
  LoaderCircle,
  ArrowRight,
  Download,
} from "lucide-react";
import { jsPDF } from "jspdf";

import "./PaymentCallback.css";
import SiteNavbar from "./SiteNavbar";
import SiteFooter from "./SiteFooter";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8787";

function formatCurrency(amount) {
  return `NGN ${(Number(amount) || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString("en-NG", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function downloadReceipt(receipt) {
  if (!receipt) return;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  const green = [18, 61, 50];
  const orange = [231, 139, 53];
  const grey = [105, 118, 110];

  // Header background
  doc.setFillColor(...green);
  doc.rect(0, 0, pageWidth, 58, "F");

  // Brand
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.text("THE ADVENTURERS CLUB", 20, 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("DISCOVER. EXPLORE. EXPERIENCE.", 20, 33);

  // Receipt title
  doc.setTextColor(...orange);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("PAYMENT RECEIPT", pageWidth - 20, 24, {
    align: "right",
  });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text("OFFICIAL BOOKING CONFIRMATION", pageWidth - 20, 33, {
    align: "right",
  });

  // Payment status
  doc.setFillColor(231, 245, 235);
  doc.roundedRect(20, 70, pageWidth - 40, 25, 3, 3, "F");

  doc.setTextColor(25, 135, 84);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("PAYMENT SUCCESSFUL - PAID", pageWidth / 2, 85, {
    align: "center",
  });

  // Amount
  doc.setTextColor(...grey);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("AMOUNT PAID", 20, 113);

  doc.setTextColor(...green);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(25);
  doc.text(formatCurrency(receipt.amount), 20, 126);

  let y = 151;

  function addSection(title) {
    doc.setFillColor(247, 245, 239);
    doc.roundedRect(20, y, pageWidth - 40, 10, 2, 2, "F");

    doc.setTextColor(...green);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(title.toUpperCase(), 24, y + 7);

    y += 18;
  }

  function addRow(label, value) {
    doc.setTextColor(...grey);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(label, 24, y);

    doc.setTextColor(35, 45, 40);
    doc.setFont("helvetica", "bold");
    doc.text(String(value || "Not available"), 85, y);

    y += 10;
  }

  // Customer details
  addSection("Customer Information");
  addRow("Full Name", receipt.customerName);
  addRow("Email Address", receipt.email);
  addRow("Phone Number", receipt.phone);

  y += 5;

  // Adventure details
  addSection("Adventure Details");
  addRow("Adventure", receipt.adventureTitle);
  addRow("Destination", receipt.destination);
  addRow("Departure Date", formatDate(receipt.departureAt));

  y += 5;

  // Payment details
  addSection("Payment Information");
  addRow("Booking ID", receipt.bookingId);
  addRow("Payment Reference", receipt.reference);
  addRow("Payment Date", formatDate(receipt.paidAt));
  addRow("Payment Status", "PAID");

  // Footer
  const footerY = Math.max(y + 15, 275);

  doc.setDrawColor(...orange);
  doc.setLineWidth(0.5);
  doc.line(20, footerY, pageWidth - 20, footerY);

  doc.setTextColor(...green);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Thank you for booking with us!", pageWidth / 2, footerY + 10, {
    align: "center",
  });

  doc.setTextColor(...grey);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    "We look forward to exploring with you.",
    pageWidth / 2,
    footerY + 17,
    { align: "center" },
  );

  doc.save(`Adventurers-Club-Receipt-${receipt.bookingId || "booking"}.pdf`);
}

export default function PaymentCallback() {
  const [searchParams] = useSearchParams();

  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState(
    "Please wait while we confirm your payment.",
  );
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    let active = true;

    async function verifyPayment() {
      const reference =
        searchParams.get("reference") || searchParams.get("trxref");

      if (!reference) {
        if (active) {
          setStatus("failed");
          setMessage("We couldn't find your payment reference.");
        }
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/payments/verify`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reference }),
        });

        const data = await response.json();

        if (!response.ok || data.status !== "success" || !data.verified) {
          throw new Error(data.message || "We couldn't confirm your payment.");
        }

        if (!data.receipt) {
          throw new Error(
            "Payment was confirmed, but receipt information could not be retrieved. Please contact us.",
          );
        }

        if (active) {
          setReceipt(data.receipt);
          setStatus("success");
          setMessage(
            "Your payment has been confirmed. Your adventure booking is successful!",
          );
        }
      } catch (error) {
        if (active) {
          setStatus("failed");
          setMessage(
            error.message || "Payment verification failed. Please contact us.",
          );
        }
      }
    }

    verifyPayment();

    return () => {
      active = false;
    };
  }, [searchParams]);

  return (
    <main className="payment-callback-page">
      <SiteNavbar />

      <section className="callback-content">
        {status === "verifying" && (
          <>
            <div className="callback-icon verifying">
              <LoaderCircle size={45} />
            </div>

            <span className="callback-label">PAYMENT VERIFICATION</span>

            <h1>Confirming your payment...</h1>
            <p>{message}</p>
            <small>Please don't close this page.</small>
          </>
        )}

        {status === "success" && (
          <>
            <div className="callback-icon success">
              <CheckCircle size={45} />
            </div>

            <span className="callback-label">BOOKING CONFIRMED</span>

            <h1>You're going on an adventure!</h1>

            <p>{message}</p>

            {receipt && (
              <div className="receipt-summary">
                <div>
                  <span>Adventure</span>
                  <strong>{receipt.adventureTitle}</strong>
                </div>

                <div>
                  <span>Amount paid</span>
                  <strong>{formatCurrency(receipt.amount)}</strong>
                </div>

                <div>
                  <span>Booking ID</span>
                  <strong>{receipt.bookingId}</strong>
                </div>

                <div>
                  <span>Payment status</span>
                  <strong className="receipt-paid">PAID</strong>
                </div>
              </div>
            )}

            <button
              type="button"
              className="receipt-download-button"
              onClick={() => downloadReceipt(receipt)}
              disabled={!receipt}
            >
              <Download size={19} />
              Download Payment Receipt
            </button>

            <Link to="/" className="callback-button">
              Return to homepage <ArrowRight size={18} />
            </Link>
          </>
        )}

        {status === "failed" && (
          <>
            <div className="callback-icon failed">
              <XCircle size={45} />
            </div>

            <span className="callback-label">VERIFICATION UNSUCCESSFUL</span>

            <h1>We couldn't confirm your payment.</h1>

            <p>{message}</p>

            <p>
              If money was deducted from your account, please contact us before
              attempting another payment.
            </p>

            <Link to="/" className="callback-button">
              Return to homepage <ArrowRight size={18} />
            </Link>
          </>
        )}
      </section>

      <SiteFooter />
    </main>
  );
}
