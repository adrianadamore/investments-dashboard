package com.adriana.investmentsapi.controller;

import com.adriana.investmentsapi.model.Investment;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*") // libera o front-end local
public class InvestmentController {

    private final List<Investment> mockInvestments = List.of(
        new Investment(1L, "Tesouro Selic 2029", "Renda Fixa", 5000.00, 11.2, "Baixo"),
        new Investment(2L, "CDB Liquidez Diária", "Renda Fixa", 3200.00, 10.8, "Baixo"),
        new Investment(3L, "ITUB4 (Itaú Unibanco)", "Ações", 2500.00, 14.5, "Médio"),
        new Investment(4L, "PETR4 (Petrobras)", "Ações", 1800.00, 18.2, "Alto"),
        new Investment(5L, "MXRF11", "FIIs", 2000.00, 9.8, "Médio"),
        new Investment(6L, "HGLG11", "FIIs", 1500.00, 8.9, "Médio")
    );

    @GetMapping("/investments")
    public List<Investment> getInvestments(@RequestParam(required = false) String type) {
        if (type == null || type.isBlank() || type.equalsIgnoreCase("Todos")) {
            return mockInvestments;
        }
        return mockInvestments.stream()
            .filter(i -> i.type().equalsIgnoreCase(type))
            .toList();
    }

    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        double totalInvested = mockInvestments.stream().mapToDouble(Investment::amount).sum();
        double avgProfitability = mockInvestments.stream()
            .mapToDouble(Investment::profitability)
            .average()
            .orElse(0.0);

        return Map.of(
            "totalInvested", totalInvested,
            "averageProfitability", Math.round(avgProfitability * 100.0) / 100.0,
            "assetCount", mockInvestments.size()
        );
    }
}