package invoiceflow;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.pdfbox.rendering.PDFRenderer;

import java.nio.file.*;
import java.util.*;
import javax.imageio.ImageIO;

@RestController
@RequestMapping("/api/ocr")
public class OcrController {

    private static final String TESSERACT =
        "C:/Program Files/Tesseract-OCR/tesseract.exe";

    @PostMapping("/extract")
    public Map<String, String> extract(
        @RequestParam("file") MultipartFile file
    ) throws Exception {

        if (file.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "File is empty");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Maximum file size is 10 MB");
        }

        String name = Objects.toString(
            file.getOriginalFilename(), ""
        ).toLowerCase(Locale.ROOT);

        String text;

        if (name.endsWith(".pdf")) {

            try (PDDocument document =
                    Loader.loadPDF(file.getBytes())) {

                if (document.getNumberOfPages() > 10) {
                    throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Maximum 10 PDF pages allowed");
                }

                PDFTextStripper stripper =
                    new PDFTextStripper();

                PDFRenderer renderer =
                    new PDFRenderer(document);

                StringBuilder result = new StringBuilder();

                for (int page = 0;
                     page < document.getNumberOfPages();
                     page++) {

                    stripper.setStartPage(page + 1);
                    stripper.setEndPage(page + 1);

                    String pageText = stripper.getText(document);

                    if (pageText.isBlank()) {

                        Path image = Files.createTempFile(
                            "invoice-page-", ".png");

                        try {
                            ImageIO.write(
                                renderer.renderImageWithDPI(page, 200),
                                "png", image.toFile());

                            pageText = runOCR(image);

                        } finally {
                            Files.deleteIfExists(image);
                        }
                    }

                    result.append(pageText).append("\n");
                }

                text = result.toString();
            }

        } else if (name.endsWith(".png")
                || name.endsWith(".jpg")
                || name.endsWith(".jpeg")) {

            Path temp = Files.createTempFile(
                "invoice-", ".img");

            try {
                file.transferTo(temp);
                text = runOCR(temp);
            } finally {
                Files.deleteIfExists(temp);
            }

        } else {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only PDF, PNG and JPG files are supported");
        }

        return Map.of(
            "fileName", name,
            "extractedText", text.trim(),
            "invoiceId", InvoiceParser.parse(text).get("invoiceId"),
            "companyName", InvoiceParser.parse(text).get("companyName"),
            "amount", InvoiceParser.parse(text).get("amount"),
            "invoiceDate", InvoiceParser.parse(text).get("invoiceDate")
        );
    }

    private String runOCR(Path image) throws Exception {

        Path output = Files.createTempFile(
            "ocr-output-", ".txt");

        Path errors = Files.createTempFile(
            "ocr-errors-", ".txt");

        Process process = null;

        try {
            process = new ProcessBuilder(
                TESSERACT,
                image.toString(),
                "stdout",
                "-l", "eng"
            )
            .redirectOutput(output.toFile())
            .redirectError(errors.toFile())
            .start();

            if (!process.waitFor(
                    60, java.util.concurrent.TimeUnit.SECONDS)) {

                process.destroyForcibly();
                process.waitFor();
                throw new IllegalStateException("OCR timed out");
            }

            if (process.exitValue() != 0) {
                throw new IllegalStateException("OCR failed");
            }

            return Files.readString(output);

        } finally {
            if (process != null && process.isAlive()) {
                process.destroyForcibly();
            }

            Files.deleteIfExists(output);
            Files.deleteIfExists(errors);
        }
    }
}