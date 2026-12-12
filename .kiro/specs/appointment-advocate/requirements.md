# Requirements Document

## Introduction

Appointment Advocate is a web application for the InnovateHER hackathon (Women's Health & Wellness track). Women often have symptoms dismissed or under-explained in short medical appointments. The user describes symptoms in their own words, by typing or speaking. The system uses an LLM to turn that description into a one-page, doctor-ready summary with a symptom timeline, key details and suggested questions to ask. The user can review, edit and download the summary as a PDF. The stack is TypeScript with a React (Vite) frontend and a Node/Express backend that calls an LLM API.

## Glossary

- **Appointment_Advocate**: The overall web application, including the Frontend and the Backend.
- **Frontend**: The React (Vite) single-page application that runs in the user's browser.
- **Backend**: The Node/Express server that receives requests from the Frontend and calls the LLM_Service.
- **LLM_Service**: The external large language model API used by the Backend to generate summaries.
- **Symptom_Description**: Free-form text, typed or transcribed from speech, in which the user describes their symptoms.
- **Summary**: The structured one-page document generated from a Symptom_Description, containing a chief concern, a Symptom_Timeline, key details, and Suggested_Questions.
- **Symptom_Timeline**: An ordered list of symptoms with onset, duration, frequency and severity where the user provided them.
- **Suggested_Questions**: A list of questions the user may ask the doctor, generated from the Summary.
- **Summary_PDF**: A printable PDF file containing the Summary.
- **Voice_Input**: A feature that transcribes the user's speech into a Symptom_Description using the browser's speech recognition capability.
- **Disclaimer**: A visible statement that Appointment_Advocate does not provide medical advice or diagnosis.
- **Urgent_Symptom**: A symptom from a predefined list of emergency indicators, such as chest pain, difficulty breathing, or severe bleeding.
- **Emergency_Notice**: A visible message advising the user to contact emergency services.

## Requirements

### Requirement 1: Symptom Entry

**User Story:** As a patient, I want to describe my symptoms in my own words, so that I can capture everything I want to tell my doctor.

#### Acceptance Criteria

1. THE Frontend SHALL provide a text field for entering a Symptom_Description.
2. WHEN the user submits a Symptom_Description containing fewer than 20 characters, THE Frontend SHALL display a message asking the user to provide more detail.
3. WHEN the user submits a Symptom_Description containing more than 5000 characters, THE Frontend SHALL display a message stating the maximum length.
4. WHILE a Symptom_Description is longer than 4500 characters, THE Frontend SHALL display the remaining character count.

### Requirement 2: Voice Input

**User Story:** As a patient, I want to speak my symptoms instead of typing, so that I can describe them more easily.

#### Acceptance Criteria

1. WHERE the browser supports speech recognition, THE Frontend SHALL provide a control to start and stop Voice_Input.
2. WHEN Voice_Input produces transcribed text, THE Frontend SHALL append the text to the Symptom_Description field.
3. WHERE the browser does not support speech recognition, THE Frontend SHALL hide the Voice_Input control.
4. IF the user denies microphone permission, THEN THE Frontend SHALL display a message explaining that Voice_Input is unavailable and keep the text field usable.

### Requirement 3: Summary Generation

**User Story:** As a patient, I want my description turned into a clear summary, so that my doctor can understand my situation quickly.

#### Acceptance Criteria

1. WHEN the user submits a valid Symptom_Description, THE Backend SHALL send it to the LLM_Service and return a Summary.
2. THE Summary SHALL contain a chief concern, a Symptom_Timeline, key details, and Suggested_Questions.
3. THE Summary SHALL contain only information that is present in the Symptom_Description.
4. IF the Symptom_Description does not state a value for a Symptom_Timeline field, THEN THE Summary SHALL mark the field as "not specified".
5. WHILE the Backend is waiting for the LLM_Service, THE Frontend SHALL display a loading indicator.
6. THE Backend SHALL return the Summary in a structured format that the Frontend validates before display.

### Requirement 4: Suggested Questions

**User Story:** As a patient, I want suggested questions for my doctor, so that I can advocate for myself during the appointment.

#### Acceptance Criteria

1. THE Summary SHALL contain between 3 and 8 Suggested_Questions.
2. THE Suggested_Questions SHALL relate to the symptoms in the Symptom_Description.
3. THE Frontend SHALL allow the user to remove a Suggested_Question from the Summary.
4. THE Frontend SHALL allow the user to add a custom question to the Summary.

### Requirement 5: Review and Edit

**User Story:** As a patient, I want to review and edit the summary, so that it is accurate before I share it.

#### Acceptance Criteria

1. THE Frontend SHALL display the Summary in editable fields.
2. WHEN the user edits a Summary field, THE Frontend SHALL update the displayed Summary immediately.
3. WHEN the user selects the regenerate control, THE Frontend SHALL submit the current Symptom_Description to the Backend again and replace the Summary with the new result.

### Requirement 6: PDF Export

**User Story:** As a patient, I want to download the summary as a PDF, so that I can print it or show it on my phone at the appointment.

#### Acceptance Criteria

1. WHEN the user selects the download control, THE Frontend SHALL generate a Summary_PDF from the current Summary.
2. THE Summary_PDF SHALL fit on a single page for a Summary with up to 8 Suggested_Questions and up to 10 Symptom_Timeline entries.
3. THE Summary_PDF SHALL include the generation date and the Disclaimer.

### Requirement 7: Safety Guidance

**User Story:** As a patient, I want clear safety guidance, so that I do not mistake the tool for medical advice or delay emergency care.

#### Acceptance Criteria

1. THE Frontend SHALL display the Disclaimer on the input screen and on the Summary screen.
2. WHEN a submitted Symptom_Description contains an Urgent_Symptom, THE Frontend SHALL display the Emergency_Notice before the Summary.
3. THE Backend SHALL instruct the LLM_Service not to provide a diagnosis or treatment recommendation.

### Requirement 8: Privacy

**User Story:** As a patient, I want my health information handled carefully, so that my privacy is protected.

#### Acceptance Criteria

1. THE Backend SHALL NOT write a Symptom_Description or Summary to persistent storage.
2. THE Backend SHALL NOT include a Symptom_Description or Summary in application logs.
3. THE Backend SHALL keep the LLM_Service API key in an environment variable and SHALL NOT send the key to the Frontend.
4. THE Frontend SHALL transmit a Symptom_Description to the Backend over HTTPS in deployed environments.

### Requirement 9: Error Handling

**User Story:** As a patient, I want the app to handle failures gracefully, so that I do not lose what I typed.

#### Acceptance Criteria

1. IF the LLM_Service returns an error or does not respond within 30 seconds, THEN THE Backend SHALL return an error response and THE Frontend SHALL display a retry option.
2. IF the LLM_Service returns output that does not match the Summary structure, THEN THE Backend SHALL return an error response.
3. WHEN an error occurs, THE Frontend SHALL preserve the Symptom_Description in the text field.
4. WHEN the Backend receives more than 10 requests from one client within one minute, THE Backend SHALL reject further requests with a rate-limit response.

### Requirement 10: Accessibility

**User Story:** As a user with accessibility needs, I want the app to be usable with a keyboard and a screen reader, so that more women can use it.

#### Acceptance Criteria

1. THE Frontend SHALL allow every interactive control to be operated with the keyboard alone.
2. THE Frontend SHALL provide a text label for every form field and control.
3. THE Frontend SHALL use text and background colors with a contrast ratio of at least 4.5:1.
4. WHEN the Summary finishes loading, THE Frontend SHALL announce the result to assistive technology.
