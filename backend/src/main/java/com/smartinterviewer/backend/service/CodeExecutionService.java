package com.smartinterviewer.backend.service;

import org.springframework.stereotype.Service;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileWriter;
import java.io.InputStreamReader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;

@Service
public class CodeExecutionService {

    public String executeCode(String language, String code) {
        Path tempDir = null;
        try {
            tempDir = Files.createTempDirectory("code_exec_");
            String fileName;
            String compileCmd = null;
            String runCmd = null;

            switch (language.toLowerCase()) {
                case "python":
                    fileName = "script.py";
                    runCmd = "python " + fileName;
                    break;
                case "java":
                    fileName = "Main.java";
                    compileCmd = "javac Main.java";
                    runCmd = "java Main";
                    break;
                case "cpp":
                case "c++":
                    fileName = "program.cpp";
                    compileCmd = "g++ program.cpp -o program";
                    if (System.getProperty("os.name").toLowerCase().contains("win")) {
                        runCmd = "program.exe";
                    } else {
                        runCmd = "./program";
                    }
                    break;
                case "javascript":
                case "js":
                    fileName = "script.js";
                    runCmd = "node script.js";
                    break;
                default:
                    return "Error: Unsupported language: " + language;
            }

            File sourceFile = new File(tempDir.toFile(), fileName);
            try (FileWriter writer = new FileWriter(sourceFile)) {
                writer.write(code);
            }

            StringBuilder output = new StringBuilder();

            // Compilation (if needed)
            if (compileCmd != null) {
                File compileOutFile = new File(tempDir.toFile(), "compile_out.txt");
                ProcessBuilder compilePb = new ProcessBuilder(compileCmd.split(" "));
                compilePb.directory(tempDir.toFile());
                compilePb.redirectErrorStream(true);
                compilePb.redirectOutput(compileOutFile);
                Process compileProcess = compilePb.start();

                boolean compiled = compileProcess.waitFor(10, TimeUnit.SECONDS);
                if (!compiled || compileProcess.exitValue() != 0) {
                    if (!compiled)
                        compileProcess.destroy();
                    String out = compileOutFile.exists() ? new String(Files.readAllBytes(compileOutFile.toPath())) : "";
                    return "Compilation Failed:\n" + out;
                }
            }

            // Execution
            if (runCmd != null) {
                File runOutFile = new File(tempDir.toFile(), "run_out.txt");
                ProcessBuilder runPb = new ProcessBuilder(runCmd.split(" "));
                runPb.directory(tempDir.toFile());
                runPb.redirectErrorStream(true);
                runPb.redirectOutput(runOutFile);
                Process runProcess = runPb.start();

                boolean finished = runProcess.waitFor(5, TimeUnit.SECONDS);
                if (!finished) {
                    runProcess.destroy();
                    runProcess.waitFor(1, TimeUnit.SECONDS); // wait for destroy
                    return "Error: Time Limit Exceeded";
                }

                String out = runOutFile.exists() ? new String(Files.readAllBytes(runOutFile.toPath())) : "";
                output.append(out);
            }

            return output.toString();

        } catch (Exception e) {
            e.printStackTrace();
            return "Error: " + e.getMessage();
        } finally {
            if (tempDir != null) {
                deleteDirectory(tempDir.toFile());
            }
        }
    }

    private void deleteDirectory(File directory) {
        File[] files = directory.listFiles();
        if (files != null) {
            for (File file : files) {
                deleteDirectory(file);
            }
        }
        directory.delete();
    }
}
