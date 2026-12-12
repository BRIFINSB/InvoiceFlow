package invoiceflow;

import java.util.*;
import java.math.BigDecimal;

public class RiskEngine {

    public static Map<String, Object> analyze(
            Invoice invoice, List<Invoice> invoices) {

        int score = 0;
        List<String> reasons = new ArrayList<>();

        if (invoice.amount.compareTo(
                new BigDecimal("500000")) >= 0) {
            score += 60;
            reasons.add("Very high invoice amount");

        } else if (invoice.amount.compareTo(
                new BigDecimal("100000")) >= 0) {
            score += 30;
            reasons.add("High invoice amount");
        }

        double average = invoices.stream()
            .filter(i -> !Objects.equals(i.id, invoice.id))
            .mapToDouble(i -> i.amount.doubleValue())
            .average().orElse(0);

        if (invoices.size() >= 5 && average > 0 &&
                invoice.amount.doubleValue() > average * 3) {
            score += 40;
            reasons.add("Unusual invoice amount");
        }

        boolean similar = invoices.stream().anyMatch(i ->
            !Objects.equals(i.id, invoice.id) &&
            i.companyName.equalsIgnoreCase(invoice.companyName) &&
            i.amount.compareTo(invoice.amount) == 0
        );

        if (similar) {
            score += 30;
            reasons.add("Possible duplicate invoice");
        }

        score = Math.min(score, 100);

        String level = score >= 60 ? "HIGH" :
                       score >= 30 ? "MEDIUM" : "LOW";

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("invoiceId", invoice.invoiceId);
        result.put("companyName", invoice.companyName);
        result.put("amount", invoice.amount);
        result.put("riskScore", score);
        result.put("riskLevel", level);
        result.put("reasons", reasons);

        return result;
    }
}