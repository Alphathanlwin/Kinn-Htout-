package com.uit.scirs.notification.mapper;

import com.uit.scirs.notification.entity.Notification;
import com.uit.scirs.notification.entity.NotificationType;
import com.uit.scirs.report.entity.Report;
import com.uit.scirs.report.entity.AiTriageDecision;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

class NotificationMapperTest {
    @Test
    void notificationCarriesTheLinkedReportsActualReviewDecision() {
        Report report = new Report();
        report.setId(97L);
        report.setReportCode("RPT-2026-000041");
        report.setAiTriaged(true);
        report.setAiConfidenceScore(93);
        report.setAiTriageDecision(AiTriageDecision.AUTO_ROUTED);
        Notification notification = new Notification();
        notification.setType(NotificationType.NEW_REPORT);
        notification.setTitle("New report assigned to your department");
        notification.setReport(report);
        var dto = new NotificationMapper().toDTO(notification);
        assertThat(dto.getAiTriageDecision()).isEqualTo("AUTO_ROUTED");
        assertThat(dto.isAiTriaged()).isTrue();
        assertThat(dto.getAiConfidenceScore()).isEqualTo(93);
    }
}
