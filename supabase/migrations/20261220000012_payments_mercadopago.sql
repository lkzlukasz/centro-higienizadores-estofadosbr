-- Provedor de pagamento ativo: Mercado Pago (a integração Stripe continua disponível no código).
update public.app_settings set value = jsonb_set(value, '{provider}', '"mercadopago"') where key = 'payments';
