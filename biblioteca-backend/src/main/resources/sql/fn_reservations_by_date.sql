-- Función almacenada para agrupar reservas por fecha en orden cronológico
CREATE OR REPLACE FUNCTION fn_reservations_by_date()
RETURNS TABLE (quantity INT, reservationdate TEXT)
AS $$
BEGIN
  RETURN QUERY
  SELECT (count(*)::int) AS quantity,
         to_char(r.fecha_reserva, 'dd/MM/yyyy') AS reservationdate
  FROM reservation r
  GROUP BY to_char(r.fecha_reserva, 'dd/MM/yyyy')
  ORDER BY min(r.fecha_reserva) ASC;
END;
$$ LANGUAGE plpgsql;
