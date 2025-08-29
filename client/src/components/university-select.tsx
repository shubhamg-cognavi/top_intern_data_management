import { useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface University {
  id: string;
  name: string;
  shortName?: string;
  location?: string;
  type?: string;
  priority: number;
}

interface UniversitySelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export default function UniversitySelect({ value, onChange, placeholder = "Select university...", className }: UniversitySelectProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newUniversityName, setNewUniversityName] = useState("");
  const [newUniversityShortName, setNewUniversityShortName] = useState("");
  const [newUniversityLocation, setNewUniversityLocation] = useState("");
  const [newUniversityType, setNewUniversityType] = useState("");

  const queryClient = useQueryClient();

  // Fetch universities with search
  const { data: universities = [], isLoading } = useQuery<University[]>({
    queryKey: ['/api/universities', ...(searchQuery ? [`?search=${encodeURIComponent(searchQuery)}`] : [])],
    enabled: open || searchQuery.length > 0,
  });

  // Create university mutation
  const createUniversityMutation = useMutation({
    mutationFn: async (newUniversity: { name: string; shortName?: string; location?: string; type?: string; priority?: number }) => {
      const response = await apiRequest('POST', '/api/universities', newUniversity);
      return await response.json();
    },
    onSuccess: (newUniversity: University) => {
      // Invalidate and refetch universities
      queryClient.invalidateQueries({ queryKey: ['/api/universities'] });
      
      // Set the new university as selected
      onChange(newUniversity.name);
      setShowAddDialog(false);
      setOpen(false);
      
      // Reset form
      setNewUniversityName("");
      setNewUniversityShortName("");
      setNewUniversityLocation("");
      setNewUniversityType("");
    },
  });

  const handleCreateUniversity = () => {
    if (!newUniversityName.trim()) return;

    createUniversityMutation.mutate({
      name: newUniversityName.trim(),
      shortName: newUniversityShortName.trim() || undefined,
      location: newUniversityLocation.trim() || undefined,
      type: newUniversityType || undefined,
      priority: 100, // Default priority for user-added universities
    });
  };

  const handleSearchChange = (search: string) => {
    setSearchQuery(search);
  };

  const selectedUniversity = universities.find((uni: University) => uni.name === value);

  return (
    <div className={className}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            data-testid="university-select-trigger"
          >
            {selectedUniversity ? (
              <div className="flex flex-col items-start">
                <span>{selectedUniversity.name}</span>
                {selectedUniversity.location && (
                  <span className="text-xs text-muted-foreground">{selectedUniversity.location}</span>
                )}
              </div>
            ) : value ? (
              value
            ) : (
              placeholder
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput 
              placeholder="Search universities..." 
              value={searchQuery}
              onValueChange={handleSearchChange}
              data-testid="university-search-input"
            />
            <CommandList>
              {isLoading ? (
                <div className="p-4 text-sm text-muted-foreground">Loading universities...</div>
              ) : (
                <>
                  <CommandEmpty>
                    <div className="p-4 text-center">
                      <p className="text-sm text-muted-foreground mb-3">
                        No university found with "{searchQuery}"
                      </p>
                      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="gap-2" data-testid="add-university-button">
                            <Plus className="h-4 w-4" />
                            Add "{searchQuery}"
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Add New University</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 pt-4">
                            <div>
                              <Label htmlFor="university-name">University Name *</Label>
                              <Input
                                id="university-name"
                                value={newUniversityName}
                                onChange={(e) => setNewUniversityName(e.target.value)}
                                placeholder="Enter university name"
                                className="mt-2"
                                data-testid="input-new-university-name"
                              />
                            </div>
                            <div>
                              <Label htmlFor="university-short-name">Short Name / Acronym</Label>
                              <Input
                                id="university-short-name"
                                value={newUniversityShortName}
                                onChange={(e) => setNewUniversityShortName(e.target.value)}
                                placeholder="e.g., IIT Delhi, MIT"
                                className="mt-2"
                                data-testid="input-new-university-short-name"
                              />
                            </div>
                            <div>
                              <Label htmlFor="university-location">Location</Label>
                              <Input
                                id="university-location"
                                value={newUniversityLocation}
                                onChange={(e) => setNewUniversityLocation(e.target.value)}
                                placeholder="e.g., New Delhi, Mumbai"
                                className="mt-2"
                                data-testid="input-new-university-location"
                              />
                            </div>
                            <div>
                              <Label htmlFor="university-type">Type</Label>
                              <Select value={newUniversityType} onValueChange={setNewUniversityType}>
                                <SelectTrigger className="mt-2" data-testid="select-new-university-type">
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="iit">IIT</SelectItem>
                                  <SelectItem value="nit">NIT</SelectItem>
                                  <SelectItem value="iiit">IIIT</SelectItem>
                                  <SelectItem value="university">University</SelectItem>
                                  <SelectItem value="college">College</SelectItem>
                                  <SelectItem value="institute">Institute</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="flex gap-2 pt-4">
                              <Button
                                onClick={handleCreateUniversity}
                                disabled={!newUniversityName.trim() || createUniversityMutation.isPending}
                                className="flex-1"
                                data-testid="button-create-university"
                              >
                                {createUniversityMutation.isPending ? "Adding..." : "Add University"}
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => setShowAddDialog(false)}
                                className="flex-1"
                                data-testid="button-cancel-add-university"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CommandEmpty>
                  <CommandGroup>
                    {universities.map((university: University) => (
                      <CommandItem
                        key={university.id}
                        value={university.name}
                        onSelect={() => {
                          onChange(university.name);
                          setOpen(false);
                        }}
                        data-testid={`university-option-${university.id}`}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            value === university.name ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span>{university.name}</span>
                            {university.shortName && (
                              <span className="text-xs text-muted-foreground">({university.shortName})</span>
                            )}
                          </div>
                          {university.location && (
                            <span className="text-xs text-muted-foreground">{university.location}</span>
                          )}
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}