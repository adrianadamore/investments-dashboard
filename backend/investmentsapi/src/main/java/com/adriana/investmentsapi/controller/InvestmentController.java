package com.adriana.investmentsapi.controller;

import com.adriana.investmentsapi.model.Investment;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class InvestmentController {

    private final AtomicLong idGenerator = new AtomicLong(7);
    private final RestClient restClient = RestClient.create();

    private static final List<Investment> INITIAL_INVESTMENTS = List.of(
            new Investment(1L, "Tesouro Selic 2029", "Renda Fixa", 5000.00, 11.2, "Baixo"),
            new Investment(2L, "CDB Liquidez Diária", "Renda Fixa", 3200.00, 10.8, "Baixo"),
            new Investment(3L, "ITUB4 (Itaú Unibanco)", "Ações", 2500.00, 14.5, "Médio"),
            new Investment(4L, "PETR4 (Petrobras)", "Ações", 1800.00, 18.2, "Alto"),
            new Investment(5L, "MXRF11", "FIIs", 2000.00, 9.8, "Médio"),
            new Investment(6L, "HGLG11", "FIIs", 1500.00, 8.9, "Médio")
    );

    private final List<Investment> investments = new ArrayList<>(INITIAL_INVESTMENTS);

    @GetMapping("/investments")
    public List<Investment> getInvestments(@RequestParam(required = false) String type) {
        double realSelic = (double) getSelicRate().get("selicAnnual");

        return investments.stream()
                .filter(i -> type == null || type.isBlank() || type.equalsIgnoreCase("Todos")
                        || i.type().equalsIgnoreCase(type))
                .map(i -> {
                    if (i.name().toLowerCase().contains("selic")) {
                        return new Investment(i.id(), i.name(), i.type(), i.amount(), realSelic, i.riskProfile());
                    }

                    if (i.type().equalsIgnoreCase("Ações") || i.type().equalsIgnoreCase("FIIs")) {
                        String ticker = i.name().split(" ")[0];
                        Double realChange = fetchStockChangePercent(ticker);
                        if (realChange != null) {
                            return new Investment(i.id(), i.name(), i.type(), i.amount(), realChange, i.riskProfile());
                        }
                    }
                    return i;
                })
                .toList();
    }

    @PostMapping("/investments")
    public Investment addInvestment(@RequestBody Investment newInvestment) {
        Investment created = new Investment(
                idGenerator.getAndIncrement(),
                newInvestment.name(),
                newInvestment.type(),
                newInvestment.amount(),
                newInvestment.profitability(),
                newInvestment.riskProfile()
        );
        investments.add(created);
        return created;
    }

    @PostMapping("/investments/reset")
    public List<Investment> resetInvestments() {
        investments.clear();
        investments.addAll(INITIAL_INVESTMENTS);
        idGenerator.set(7);
        return getInvestments(null);
    }

    @PostMapping("/investments/clear")
    public List<Investment> clearInvestments() {
        investments.clear();
        idGenerator.set(1);
        return List.of();
    }

    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        List<Investment> updated = getInvestments(null);

        double totalInvested = updated.stream().mapToDouble(Investment::amount).sum();
        double avgProfitability = updated.stream()
                .mapToDouble(Investment::profitability)
                .average()
                .orElse(0.0);

        return Map.of(
                "totalInvested", totalInvested,
                "averageProfitability", Math.round(avgProfitability * 100.0) / 100.0,
                "assetCount", updated.size()
        );
    }

    @GetMapping("/rates/selic")
    public Map<String, Object> getSelicRate() {
        try {
            List<Map<String, String>> response = restClient.get()
                    .uri("https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json")
                    .retrieve()
                    .body(List.class);

            if (response != null && !response.isEmpty()) {
                return Map.of(
                        "selicAnnual", Double.parseDouble(response.get(0).get("valor")),
                        "date", response.get(0).get("data"),
                        "source", "Banco Central do Brasil (SGS 432)"
                );
            }
        } catch (Exception e) {
            // valor de segurança se a API falhar
        }
        return Map.of(
                "selicAnnual", 11.25,
                "date", "Fallback",
                "source", "Estimativa local"
        );
    }

    @GetMapping("/quote/{ticker}")
    public Object getStockQuote(@PathVariable String ticker) {
        try {
            return restClient.get()
                    .uri("https://brapi.dev/api/quote/{ticker}", ticker.toUpperCase())
                    .retrieve()
                    .body(Map.class);
        } catch (Exception e) {
            return Map.of("error", "Não foi possível consultar a cotação de " + ticker);
        }
    }

    private Double fetchStockChangePercent(String ticker) {
        try {
            Map<String, Object> quoteResponse = (Map<String, Object>) getStockQuote(ticker);
            List results = (List) quoteResponse.get("results");
            if (results != null && !results.isEmpty()) {
                Map first = (Map) results.get(0);
                Object change = first.get("regularMarketChangePercent");
                if (change != null) {
                    return Double.parseDouble(change.toString());
                }
            }
        } catch (Exception e) {
            // se falhar ou a API pedir token, devolve null para manter o valor antigo
        }
        return null;
    }
}
