import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Upload, Download, AlertCircle, CheckCircle, FileText, Users, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface CSVRow {
  [key: string]: string;
}

interface ValidationError {
  row: number;
  field: string;
  message: string;
}

interface UploadResult {
  created: number;
  updated: number;
  errors: ValidationError[];
}

export default function CSVUploadPanel() {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvData, setCsvData] = useState<CSVRow[]>([]);
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [isValidated, setIsValidated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // CSV upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/students/csv-upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Upload failed');
      }
      return response.json();
    },
    onSuccess: (result: UploadResult) => {
      setUploadResult(result);
      setUploadProgress(100);
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/metrics'] });
      toast({
        title: "Upload Complete",
        description: `Successfully processed ${result.created + result.updated} students.`,
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast({
        title: "Invalid File Type",
        description: "Please select a CSV file.",
        variant: "destructive",
      });
      return;
    }

    setCsvFile(file);
    setIsValidated(false);
    setValidationErrors([]);
    setUploadResult(null);
    setUploadProgress(0);

    // Parse CSV file
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n').filter(line => line.trim());
      if (lines.length < 2) {
        toast({
          title: "Invalid CSV",
          description: "CSV file must have at least a header row and one data row.",
          variant: "destructive",
        });
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const data = lines.slice(1).map((line, index) => {
        const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
        const row: CSVRow = {};
        headers.forEach((header, i) => {
          row[header] = values[i] || '';
        });
        row._rowNumber = (index + 2).toString(); // +2 because we start from row 2 (after header)
        return row;
      });

      setCsvData(data);
      validateCsvData(data);
    };
    reader.readAsText(file);
  };

  const validateCsvData = (data: CSVRow[]) => {
    const errors: ValidationError[] = [];
    const requiredFields = ['name', 'email', 'phone', 'university'];

    data.forEach((row, index) => {
      const rowNumber = parseInt(row._rowNumber || '0');
      
      // Check required fields
      requiredFields.forEach(field => {
        if (!row[field] || row[field].trim() === '') {
          errors.push({
            row: rowNumber,
            field,
            message: `${field} is required`
          });
        }
      });

      // Validate email format
      if (row.email && !isValidEmail(row.email)) {
        errors.push({
          row: rowNumber,
          field: 'email',
          message: 'Invalid email format'
        });
      }

      // Validate phone format
      if (row.phone && !isValidPhone(row.phone)) {
        errors.push({
          row: rowNumber,
          field: 'phone',
          message: 'Invalid phone format (should be 10 digits)'
        });
      }

      // Validate stipend expectation
      if (row.stipendExpectation && isNaN(parseInt(row.stipendExpectation))) {
        errors.push({
          row: rowNumber,
          field: 'stipendExpectation',
          message: 'Stipend expectation must be a number'
        });
      }
    });

    setValidationErrors(errors);
    setIsValidated(true);
  };

  const isValidEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const isValidPhone = (phone: string): boolean => {
    return /^\d{10}$/.test(phone.replace(/\D/g, ''));
  };

  const handleUpload = () => {
    if (!csvFile || validationErrors.length > 0) return;

    const formData = new FormData();
    formData.append('csvFile', csvFile);

    setUploadProgress(10);
    uploadMutation.mutate(formData);
  };

  const downloadTemplate = () => {
    const headers = [
      'name', 'email', 'phone', 'university', 'degree', 'course', 'year',
      'hardSkills', 'softSkills', 'internshipRole', 'internshipMode', 
      'internshipCity', 'internshipDuration', 'stipendExpectation',
      'projects', 'achievements', 'languages', 'status'
    ];
    
    const sampleData = [
      'John Doe', 'john@example.com', '9876543210', 'Mumbai University', 
      'bachelor', 'Computer Science', '2024', 
      'JavaScript:can_use;Python:can_teach', 'Communication:can_use;Leadership:know_about',
      'Frontend Developer', 'hybrid', 'Mumbai', '3_months', '15000',
      'Portfolio Website|Personal portfolio built with React|JavaScript,CSS,HTML|https://github.com/johndoe/portfolio',
      'Best Project Award|Won first place in college hackathon|Tech Fest 2023|2023-03-15',
      'English:native;Hindi:advanced', 'invited'
    ];

    const csvContent = [headers.join(','), sampleData.join(',')].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student_upload_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const clearFile = () => {
    setCsvFile(null);
    setCsvData([]);
    setValidationErrors([]);
    setIsValidated(false);
    setUploadResult(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">CSV Student Upload</h2>
          <p className="text-muted-foreground">
            Upload student data in bulk using CSV format
          </p>
        </div>
        <Button
          variant="outline"
          onClick={downloadTemplate}
          data-testid="button-download-template"
        >
          <Download className="mr-2 h-4 w-4" />
          Download Template
        </Button>
      </div>

      {/* File Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Upload className="mr-2 h-5 w-5" />
            File Upload
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
              data-testid="input-csv-file"
            />
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              data-testid="button-select-file"
            >
              <FileText className="mr-2 h-4 w-4" />
              Select CSV File
            </Button>
            {csvFile && (
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">{csvFile.name}</Badge>
                <Badge variant="outline">{csvData.length} rows</Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFile}
                  data-testid="button-clear-file"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {uploadProgress > 0 && uploadProgress < 100 && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Validation Results */}
      {isValidated && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              {validationErrors.length === 0 ? (
                <CheckCircle className="mr-2 h-5 w-5 text-green-500" />
              ) : (
                <AlertCircle className="mr-2 h-5 w-5 text-red-500" />
              )}
              Validation Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {validationErrors.length === 0 ? (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  All {csvData.length} rows passed validation. Ready to upload!
                </AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-2">
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Found {validationErrors.length} validation errors in {csvData.length} rows.
                  </AlertDescription>
                </Alert>
                
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {validationErrors.slice(0, 10).map((error, index) => (
                    <div key={index} className="text-sm text-red-600 bg-red-50 p-2 rounded">
                      Row {error.row}, {error.field}: {error.message}
                    </div>
                  ))}
                  {validationErrors.length > 10 && (
                    <div className="text-sm text-muted-foreground">
                      ... and {validationErrors.length - 10} more errors
                    </div>
                  )}
                </div>
              </div>
            )}

            {validationErrors.length === 0 && csvData.length > 0 && (
              <Button
                onClick={handleUpload}
                disabled={uploadMutation.isPending}
                className="w-full"
                data-testid="button-upload-csv"
              >
                <Users className="mr-2 h-4 w-4" />
                {uploadMutation.isPending ? 'Processing...' : `Upload ${csvData.length} Students`}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Upload Results */}
      {uploadResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="mr-2 h-5 w-5 text-green-500" />
              Upload Complete
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{uploadResult.created}</div>
                <div className="text-sm text-green-700">New Students Created</div>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{uploadResult.updated}</div>
                <div className="text-sm text-blue-700">Students Updated</div>
              </div>
            </div>

            {uploadResult.errors.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium text-red-600">Errors during processing:</h4>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {uploadResult.errors.map((error, index) => (
                    <div key={index} className="text-sm text-red-600 bg-red-50 p-2 rounded">
                      Row {error.row}, {error.field}: {error.message}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Format Guide */}
      <Card>
        <CardHeader>
          <CardTitle>CSV Format Guide</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-medium mb-2">Required Fields:</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• name</li>
                <li>• email (unique)</li>
                <li>• phone (10 digits)</li>
                <li>• university</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">Optional Fields:</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• degree, course, year</li>
                <li>• internshipRole, internshipMode</li>
                <li>• stipendExpectation (number)</li>
                <li>• status (invited/applied/live)</li>
              </ul>
            </div>
          </div>
          
          <div className="space-y-2">
            <h4 className="font-medium">Special Format Rules:</h4>
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>• <strong>Skills:</strong> Format as "skill1:proficiency1;skill2:proficiency2" (proficiency: know_about, can_use, can_teach)</li>
              <li>• <strong>Projects:</strong> Format as "title|description|skills|link" (separate multiple projects with semicolon)</li>
              <li>• <strong>Languages:</strong> Format as "language1:proficiency1;language2:proficiency2"</li>
              <li>• <strong>Achievements:</strong> Format as "title|description|organization|date"</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}