package com.uit.scirs.common.integration;

import org.springframework.web.multipart.MultipartFile;

public interface FileStorageService {

    String store(MultipartFile file, String folder);

    void delete(String url);

    /** Original bytes for rechecking a stored report; unsupported providers fail explicitly. */
    default byte[] read(String url) {
        throw new com.uit.scirs.common.exception.FileStorageException("This storage provider does not support reading a stored photo for recheck.");
    }
}
