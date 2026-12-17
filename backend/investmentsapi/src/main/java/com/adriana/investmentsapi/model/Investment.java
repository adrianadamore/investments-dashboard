package com.adriana.investmentsapi.model;

public record Investment(
    Long id,
    String name,
    String type,         // "Renda Fixa", "Ações", "FIIs"
    Double amount,       // valor aplicado
    Double profitability, // rentabilidade em %
    String riskProfile   // "Baixo", "Médio", "Alto"
) {}