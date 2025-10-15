import { NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const formData = await req.json();

    console.log("Received form data:", formData);

    const { text } = await generateText({
      model: openai("gpt-4o"),
      prompt: `Based on the following form submission, generate a comprehensive response or report:
              ${JSON.stringify(formData, null, 2)}
              Please provide a detailed, well-structured response that addresses all the information provided.`,
      maxOutputTokens: 2000,
      temperature: 0.7,
    });

    console.log("AI response generated");

    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const maxWidth = pageWidth - 2 * margin;
    const lineHeight = 7;

    // Add title
    pdf.setFontSize(16);
    pdf.setFont("helvetica", "bold");
    pdf.text("Generated Report", margin, margin);

    // Add date
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");
    pdf.text(new Date().toLocaleDateString(), margin, margin + 10);

    // Add form data section
    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.text("Form Submission:", margin, margin + 20);

    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");
    let yPosition = margin + 28;

    // Display form data
    Object.entries(formData).forEach(([key, value]) => {
      const formattedKey =
        key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, " $1");
      const text = `${formattedKey}: ${value}`;
      const lines = pdf.splitTextToSize(text, maxWidth);

      lines.forEach((line: string) => {
        if (yPosition > pageHeight - margin) {
          pdf.addPage();
          yPosition = margin;
        }
        pdf.text(line, margin, yPosition);
        yPosition += lineHeight;
      });
      yPosition += 3;
    });

    // Add AI response section
    yPosition += 10;
    if (yPosition > pageHeight - margin) {
      pdf.addPage();
      yPosition = margin;
    }

    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.text("AI Analysis:", margin, yPosition);
    yPosition += 10;

    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");
    const responseLines = pdf.splitTextToSize(text, maxWidth);

    responseLines.forEach((line: string) => {
      if (yPosition > pageHeight - margin) {
        pdf.addPage();
        yPosition = margin;
      }
      pdf.text(line, margin, yPosition);
      yPosition += lineHeight;
    });

    const pdfBase64 = pdf.output("datauristring");

    console.log("PDF generated successfully");

    return NextResponse.json({
      success: true,
      pdf: pdfBase64,
      filename: `report-${Date.now()}.pdf`,
    });
  } catch (error) {
    console.error("Error generating PDF:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to generate PDF",
      },
      { status: 500 }
    );
  }
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
