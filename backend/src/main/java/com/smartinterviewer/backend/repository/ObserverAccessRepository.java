package com.smartinterviewer.backend.repository;

import com.smartinterviewer.backend.model.ObserverAccess;
import com.smartinterviewer.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ObserverAccessRepository extends JpaRepository<ObserverAccess, Long> {
    List<ObserverAccess> findByFaculty(User faculty);

    List<ObserverAccess> findByStudent(User student);

    Optional<ObserverAccess> findByStudentAndFaculty(User student, User faculty);
}
