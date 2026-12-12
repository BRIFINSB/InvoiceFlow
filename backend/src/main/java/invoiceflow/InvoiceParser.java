package invoiceflow;

import java.util.*;
import java.util.regex.*;

public class InvoiceParser {

    public static Map<String, String> parse(String text) {

        Map<String, String> result = new LinkedHashMap<>();

        result.put("invoiceId", find(text,
            "(?im)^\\s*Invoice\\s*(?:ID|No\\.?|Number)\\s*[:#-]?\\s*([A-Z0-9/-]+)"));

        result.put("companyName", find(text,
            "(?im)^\\s*(?:Company|Vendor|Supplier)\\s*:\\s*([^\\r\\n]+)"));

        result.put("amount", find(text,
            "(?im)^\\s*(?:Grand Total|Total Amount|Amount)\\s*:\\s*(?:INR|Rs\\.?|\\u20B9)?\\s*([0-9,]+(?:\\.[0-9]{1,2})?)")
            .replace(",", ""));

        result.put("invoiceDate", find(text,
            "(?im)^\\s*(?:Invoice Date|Date)\\s*:\\s*(\\d{4}-\\d{2}-\\d{2})"));

        return result;
    }

    private static String find(String text, String regex) {
        Matcher matcher = Pattern.compile(regex).matcher(text);
        return matcher.find() ? matcher.group(1).trim() : "";
    }
}