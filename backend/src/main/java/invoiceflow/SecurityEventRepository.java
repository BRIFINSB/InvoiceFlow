package invoiceflow;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SecurityEventRepository
        extends JpaRepository<SecurityEvent, Long> {

    List<SecurityEvent> findTop100ByOrderByTimestampDesc();
}