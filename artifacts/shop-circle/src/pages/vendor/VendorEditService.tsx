import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useUpdateService, useGetService } from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const serviceSchema = z.object({
  title: z.string().min(3, { message: "Title must be at least 3 characters." }),
  description: z.string().min(10, { message: "Description must be at least 10 characters." }),
  category: z.enum(["rental", "stay", "shopping"]),
  price: z.coerce.number().min(0.01, { message: "Price must be greater than 0." }),
  priceUnit: z.enum(["per_day", "per_night", "per_item", "per_hour"]),
  location: z.string().min(2, { message: "Location is required." }),
  imageUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
});

export function VendorEditService() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const { data: service, isLoading } = useGetService(id!);
  const updateService = useUpdateService();
  const initRef = useRef<string | null>(null);

  const form = useForm<z.infer<typeof serviceSchema>>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "rental",
      price: 0,
      priceUnit: "per_day",
      location: "",
      imageUrl: "",
    },
  });

  useEffect(() => {
    if (service && initRef.current !== service.id) {
      initRef.current = service.id;
      form.reset({
        title: service.title,
        description: service.description,
        category: service.category as any,
        price: service.price,
        priceUnit: service.priceUnit as any,
        location: service.location,
        imageUrl: service.imageUrl || "",
      });
    }
  }, [service, form]);

  const onSubmit = (values: z.infer<typeof serviceSchema>) => {
    updateService.mutate(
      { serviceId: id!, data: { ...values, imageUrl: values.imageUrl || undefined } as any },
      {
        onSuccess: () => {
          toast({ title: "Service updated successfully!" });
          setLocation("/vendor/services");
        },
        onError: (err) => {
          toast({ title: "Error updating service", description: err.message, variant: "destructive" });
        }
      }
    );
  };

  if (isLoading) return <div className="p-8">Loading service...</div>;
  if (!service) return <div className="p-8">Service not found</div>;

  return (
    <div className="flex-1 p-8 pt-6 max-w-3xl mx-auto w-full">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight">Edit Service</h2>
        <p className="text-muted-foreground">Update your service details.</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField control={form.control} name="title" render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Title</FormLabel>
                  <FormControl><Input placeholder="e.g. Mountain Bike Rental" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea placeholder="Describe your service in detail..." className="h-32" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="rental">Rental</SelectItem>
                        <SelectItem value="stay">Stay</SelectItem>
                        <SelectItem value="shopping">Shopping</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="location" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl><Input placeholder="e.g. San Francisco, CA" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="price" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price ($)</FormLabel>
                    <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="priceUnit" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price Unit</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select a unit" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="per_day">Per Day</SelectItem>
                        <SelectItem value="per_night">Per Night</SelectItem>
                        <SelectItem value="per_hour">Per Hour</SelectItem>
                        <SelectItem value="per_item">Per Item</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="imageUrl" render={({ field }) => (
                <FormItem>
                  <FormLabel>Image URL (Optional)</FormLabel>
                  <FormControl><Input placeholder="https://example.com/image.jpg" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="flex justify-end gap-4 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setLocation("/vendor/services")}>Cancel</Button>
                <Button type="submit" disabled={updateService.isPending}>
                  {updateService.isPending ? "Updating..." : "Update Service"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
