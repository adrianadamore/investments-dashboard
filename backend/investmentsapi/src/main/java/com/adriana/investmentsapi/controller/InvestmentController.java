package com.adriana.investmentsapi.controller;

import com.adriana.investmentsapi.model.Investment;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

// estudo: package é o endereço do arquivo dentro do projeto
// e o import traz classes prontas do Java e Spring

@RestController // recebe requisições http e retorna em json
@RequestMapping("/api") // define o base path de todos os métodos
@CrossOrigin(origins = "*") // libera qualquer origem (react e java com portas diferentes)
public class InvestmentController {

    private final AtomicLong idGenerator = new AtomicLong(7); // contador thread-safe (ele é seguro se chegar 2 requisições ao msm tempo)
    // que gera Ids sequenciais. começa em 7, pq os ativos iniciais tem ids de 1 a 6
    private final RestClient restClient = RestClient.create(); // http client nativo do spring. serve para o backend fazer
    // outras requisições para outras apis

    private final List<Investment> investments = new ArrayList<>(List.of( // CORRIGIDO: 'i' minúsculo
    // modifiquei para uma lista **mutável** em memória com 6 registros iniciais
    // (mock/seed data), sem o new arrayList seria imutável e daria erro se eu adicionasse outro ativo/elemento no POST
        new Investment(1L, "Tesouro Selic 2029", "Renda Fixa", 5000.00, 11.2, "Baixo"),
        new Investment(2L, "CDB Liquidez Diária", "Renda Fixa", 3200.00, 10.8, "Baixo"),
        new Investment(3L, "ITUB4 (Itaú Unibanco)", "Ações", 2500.00, 14.5, "Médio"),
        new Investment(4L, "PETR4 (Petrobras)", "Ações", 1800.00, 18.2, "Alto"),
        new Investment(5L, "MXRF11", "FIIs", 2000.00, 9.8, "Médio"),
        new Investment(6L, "HGLG11", "FIIs", 1500.00, 8.9, "Médio")
    ));

    @GetMapping("/investments") // mapeia requisições GET para api investments
    public List<Investment> getInvestments(@RequestParam(required = false) String type) {
        if (type == null || type.isBlank() || type.equalsIgnoreCase("Todos")) { // se o cliente nao passou filtro, devolve toda a lista
            return investments;
        }
        return investments.stream()
            .filter(i -> i.type().equalsIgnoreCase(type)) // filtrar itens com o type ignorando maiusculas e minisculas
            .toList();
    }

    // criação de ativo
    @PostMapping("/investments") // mapeia requisições POST (criar)
    public Investment addInvestment(@RequestBody Investment newInvestment) { // pega o json da requisições e transforma em um objeto investment
        Investment created = new Investment(
            idGenerator.getAndIncrement(), // gera o ID e incrementa 1
            newInvestment.name(),
            newInvestment.type(),
            newInvestment.amount(),
            newInvestment.profitability(),
            newInvestment.riskProfile()
        );
        investments.add(created); // salva o item novo
        return created;
    }

    @GetMapping("/summary")
    public Map<String, Object> getSummary() {
        double totalInvested = investments.stream().mapToDouble(Investment::amount).sum(); // CORRIGIDO: investments
        double avgProfitability = investments.stream() // CORRIGIDO: investments
            .mapToDouble(Investment::profitability)
            .average()
            .orElse(0.0);

        return Map.of(
            "totalInvested", totalInvested,
            "averageProfitability", Math.round(avgProfitability * 100.0) / 100.0,
            "assetCount", investments.size() // CORRIGIDO: investments
        );
    }

    // ao adicionar as apis, esses métodos buscam a taxa selic real da api do bc
    @GetMapping("/rates/selic") // o catch assegura que a api nao quebre com erro 500
    public Map<String, Object> getSelicRate() {
        try {
            List <Map<String, String> > response = restClient.get() // CORRIGIDO: tipo genérico completo
            // O erro: Faltou dizer ao Java o que existe dentro da List (o >). Sem isso, sobrou só List> e o compilador achou que era uma comparação matemática
            //  (List é maior que response?).
            // correção: Como a API do Banco Central devolve um array (List) contendo objetos (Map) cujas chaves e valores vêm entre aspas (String, String),
            //  o tipo correto da variável é List> response. (Se um dia outra API devolver um número sem aspas, tipo "valor": 11.25, aí em vez de String, 
            // String tem que usar String, Object.)
                .uri("https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json")
                .retrieve()
                .body(List.class); // mapeia e busca a resposta e retorna em json com lista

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
        return Map.of( // esse é o valor de segurança!
            "selicAnnual", 11.25,
            "date", "Fallback",
            "source", "Estimativa local"
        );
    }

    // busca a cotação real de uma ação
    @GetMapping("/quote/{ticker}")
    public Object getStockQuote(@PathVariable String ticker) {
        try {
            return restClient.get()
                .uri("https://brapi.dev/api/quote/{ticker}", ticker.toUpperCase())
                .retrieve()
                .body(Map.class);
        } catch (Exception e) {
            return Map.of("error", "Não foi possível consultar a cotação de " + ticker); // também para não dar erro caso a api caia
        }
    }
}