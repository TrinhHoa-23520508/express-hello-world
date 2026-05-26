pipeline {
    agent any

    environment {
        IMAGE_NAME   = 'express-hello-world'
        SMOKE_PORT   = '3099'
        NOTIFY_EMAIL = 'trinhhoa.gl2005@gmail.com'
        GIT_SHORT    = ''
        FULL_IMAGE   = ''
    }

    options {
        timestamps()
        timeout(time: 15, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '10'))
        disableConcurrentBuilds()
    }

    stages {
        // ─────────────────────────────────────────────
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_SHORT      = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                    env.GIT_COMMIT_MSG = sh(script: 'git log -1 --pretty=%s',     returnStdout: true).trim()
                    env.GIT_AUTHOR     = sh(script: 'git log -1 --pretty=%an',    returnStdout: true).trim()
                    env.FULL_IMAGE     = "${IMAGE_NAME}:${env.GIT_SHORT}"
                }
                echo "Branch: ${env.GIT_BRANCH} | Commit: ${env.GIT_SHORT} | Author: ${env.GIT_AUTHOR}"
                echo "Message: ${env.GIT_COMMIT_MSG}"
            }
        }

        // ─────────────────────────────────────────────
        stage('Install Dependencies') {
            steps {
                sh 'node --version && npm --version'
                // npm ci đảm bảo cài đúng phiên bản trong package-lock.json
                sh 'npm ci'
            }
        }

        // ─────────────────────────────────────────────
        stage('Test') {
            steps {
                sh 'npm test'
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: 'junit.xml'
                    script {
                        if (fileExists('junit.xml')) {
                            def xml          = readFile('junit.xml')
                            def matchTests   = (xml =~ /tests="(\d+)"/)
                            def matchFails   = (xml =~ /failures="(\d+)"/)
                            env.TEST_TOTAL   = matchTests  ? matchTests[0][1]  : '0'
                            env.TEST_FAILED  = matchFails  ? matchFails[0][1]  : '0'
                            env.TEST_PASSED  = (env.TEST_TOTAL.toInteger() - env.TEST_FAILED.toInteger()).toString()
                        }
                    }
                }
            }
        }

        // ─────────────────────────────────────────────
        stage('Build Docker Image') {
            steps {
                script {
                    docker.build("${env.FULL_IMAGE}", '--no-cache .')
                    sh "docker tag ${env.FULL_IMAGE} ${IMAGE_NAME}:latest"
                    sh "docker images ${IMAGE_NAME}"
                }
            }
        }

        // ─────────────────────────────────────────────
        stage('Smoke Test') {
            steps {
                script {
                    sh """
                        echo "==> Khoi dong container de smoke test..."
                        docker run -d --name smoke-${BUILD_NUMBER} -p ${SMOKE_PORT}:3001 ${env.FULL_IMAGE}

                        echo "==> Cho container khoi dong (5s)..."
                        sleep 5

                        echo "==> Kiem tra HTTP response..."
                        HTTP_CODE=\$(curl -s -o /dev/null -w '%{http_code}' http://localhost:${SMOKE_PORT})
                        echo "HTTP status: \$HTTP_CODE"

                        echo "==> Dung container..."
                        docker stop smoke-${BUILD_NUMBER}
                        docker rm   smoke-${BUILD_NUMBER}

                        if [ "\$HTTP_CODE" != "200" ]; then
                            echo "SMOKE TEST FAILED: Expected 200, got \$HTTP_CODE"
                            exit 1
                        fi
                        echo "SMOKE TEST PASSED"
                    """
                }
            }
            post {
                failure {
                    sh "docker stop smoke-${BUILD_NUMBER} 2>/dev/null || true"
                    sh "docker rm   smoke-${BUILD_NUMBER} 2>/dev/null || true"
                }
            }
        }
    }

    // ─────────────────────────────────────────────────
    post {
        success {
            script {
                def duration = currentBuild.durationString.replace(' and counting', '')
                def htmlBody = """
                <html>
                <body style="font-family:Arial,sans-serif;color:#333">
                  <h2 style="color:#2e7d32">&#9989; BUILD THANH CONG</h2>
                  <table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;width:600px">
                    <tr style="background:#e8f5e9">
                      <td><b>Job</b></td>        <td>${env.JOB_NAME}</td>
                    </tr>
                    <tr>
                      <td><b>Build</b></td>       <td>#${env.BUILD_NUMBER}</td>
                    </tr>
                    <tr style="background:#e8f5e9">
                      <td><b>Branch</b></td>      <td>${env.GIT_BRANCH ?: 'N/A'}</td>
                    </tr>
                    <tr>
                      <td><b>Commit</b></td>      <td>${env.GIT_SHORT} — ${env.GIT_COMMIT_MSG}</td>
                    </tr>
                    <tr style="background:#e8f5e9">
                      <td><b>Author</b></td>      <td>${env.GIT_AUTHOR}</td>
                    </tr>
                    <tr>
                      <td><b>Tests</b></td>
                      <td style="color:green"><b>${env.TEST_PASSED ?: '?'} passed</b>
                          / ${env.TEST_FAILED ?: '0'} failed
                          / ${env.TEST_TOTAL ?: '?'} total</td>
                    </tr>
                    <tr style="background:#e8f5e9">
                      <td><b>Docker Image</b></td><td>${env.FULL_IMAGE}</td>
                    </tr>
                    <tr>
                      <td><b>Duration</b></td>    <td>${duration}</td>
                    </tr>
                  </table>
                  <br/>
                  <a href="${env.BUILD_URL}" style="background:#2e7d32;color:white;padding:8px 16px;text-decoration:none;border-radius:4px">
                    Xem chi tiet build
                  </a>
                </body>
                </html>
                """
                emailext(
                    subject: "[Jenkins] SUCCESS - ${env.JOB_NAME} #${env.BUILD_NUMBER} (${env.GIT_SHORT})",
                    body: htmlBody,
                    to: "${NOTIFY_EMAIL}",
                    mimeType: 'text/html'
                )
            }
        }

        failure {
            script {
                def duration = currentBuild.durationString.replace(' and counting', '')
                def htmlBody = """
                <html>
                <body style="font-family:Arial,sans-serif;color:#333">
                  <h2 style="color:#c62828">&#10060; BUILD THAT BAI</h2>
                  <table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;width:600px">
                    <tr style="background:#ffebee">
                      <td><b>Job</b></td>        <td>${env.JOB_NAME}</td>
                    </tr>
                    <tr>
                      <td><b>Build</b></td>       <td>#${env.BUILD_NUMBER}</td>
                    </tr>
                    <tr style="background:#ffebee">
                      <td><b>Branch</b></td>      <td>${env.GIT_BRANCH ?: 'N/A'}</td>
                    </tr>
                    <tr>
                      <td><b>Commit</b></td>      <td>${env.GIT_SHORT} — ${env.GIT_COMMIT_MSG}</td>
                    </tr>
                    <tr style="background:#ffebee">
                      <td><b>Author</b></td>      <td>${env.GIT_AUTHOR}</td>
                    </tr>
                    <tr>
                      <td><b>Tests</b></td>
                      <td style="color:red"><b>${env.TEST_FAILED ?: '?'} failed</b>
                          / ${env.TEST_TOTAL ?: '?'} total</td>
                    </tr>
                    <tr style="background:#ffebee">
                      <td><b>Duration</b></td>    <td>${duration}</td>
                    </tr>
                  </table>
                  <br/>
                  <a href="${env.BUILD_URL}console" style="background:#c62828;color:white;padding:8px 16px;text-decoration:none;border-radius:4px">
                    Xem Console Log
                  </a>
                </body>
                </html>
                """
                emailext(
                    subject: "[Jenkins] FAILED - ${env.JOB_NAME} #${env.BUILD_NUMBER} (${env.GIT_SHORT})",
                    body: htmlBody,
                    to: "${NOTIFY_EMAIL}",
                    mimeType: 'text/html'
                )
            }
        }

        always {
            archiveArtifacts artifacts: 'junit.xml', allowEmptyArchive: true
            cleanWs()
        }
    }
}
