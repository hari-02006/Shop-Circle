import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Car, Home as HomeIcon, ShoppingBag, ArrowRight } from "lucide-react";
import { useListFeaturedServices } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function Home() {
  const { data: featuredServices, isLoading } = useListFeaturedServices();

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative py-20 md:py-32 overflow-hidden bg-background">
        <div className="absolute inset-0 bg-primary/5 dark:bg-primary/10 -z-10" />
        <div className="container px-4 md:px-6">
          <div className="flex flex-col items-center text-center space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Badge variant="secondary" className="mb-4 text-primary bg-primary/10 hover:bg-primary/20 transition-colors">
                Your Local Service Marketplace
              </Badge>
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
                Discover local <span className="text-primary">rentals, stays,</span> and <span className="text-primary">shopping</span>.
              </h1>
              <p className="mt-6 text-xl text-muted-foreground max-w-2xl mx-auto">
                Connect with trusted vendors in your community. Book instantly, pay securely, and experience the best local services.
              </p>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Link href="/services">
                <Button size="lg" className="h-12 px-8 text-base">
                  Explore Services <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/register">
                <Button size="lg" variant="outline" className="h-12 px-8 text-base">
                  Become a Vendor
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 md:py-24 bg-muted/30">
        <div className="container px-4 md:px-6">
          <h2 className="text-3xl font-bold text-center mb-12">What are you looking for?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              { icon: Car, title: "Rentals", desc: "Cars, bikes, equipment, and more.", href: "/services?category=rental" },
              { icon: HomeIcon, title: "Stays", desc: "Villas, apartments, and unique homes.", href: "/services?category=stay" },
              { icon: ShoppingBag, title: "Shopping", desc: "Local products, crafts, and goods.", href: "/services?category=shopping" }
            ].map((cat, i) => (
              <motion.div
                key={cat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
              >
                <Link href={cat.href}>
                  <Card className="h-full hover:border-primary/50 hover:shadow-md transition-all cursor-pointer group">
                    <CardHeader className="text-center pb-2">
                      <div className="mx-auto bg-primary/10 p-4 rounded-full mb-4 group-hover:scale-110 group-hover:bg-primary/20 transition-all">
                        <cat.icon className="h-8 w-8 text-primary" />
                      </div>
                      <h3 className="text-xl font-semibold">{cat.title}</h3>
                    </CardHeader>
                    <CardContent className="text-center text-muted-foreground">
                      <p>{cat.desc}</p>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Services */}
      <section className="py-16 md:py-24">
        <div className="container px-4 md:px-6">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-bold">Featured Services</h2>
              <p className="text-muted-foreground mt-2">Top rated and most booked services this week.</p>
            </div>
            <Link href="/services">
              <Button variant="ghost" className="hidden sm:flex">
                View all <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
          
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-72 bg-muted rounded-xl animate-pulse" />
              ))}
            </div>
          ) : featuredServices && featuredServices.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredServices.slice(0, 4).map((service, i) => (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                >
                  <Link href={`/services/${service.id}`}>
                    <Card className="overflow-hidden h-full hover:shadow-lg transition-shadow cursor-pointer border-border/50">
                      <div className="aspect-[4/3] relative bg-muted overflow-hidden">
                        {service.imageUrl ? (
                          <img 
                            src={service.imageUrl} 
                            alt={service.title} 
                            className="object-cover w-full h-full hover:scale-105 transition-transform duration-500" 
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground">
                            No image
                          </div>
                        )}
                        <Badge className="absolute top-3 right-3 capitalize backdrop-blur-md bg-background/80 text-foreground hover:bg-background/90">
                          {service.category}
                        </Badge>
                      </div>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold line-clamp-1 flex-1 pr-2 text-lg">{service.title}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{service.description}</p>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <span>{service.vendorName}</span>
                          <span className="mx-2">•</span>
                          <span>★ {service.rating ? service.rating.toFixed(1) : 'New'}</span>
                        </div>
                      </CardContent>
                      <CardFooter className="p-4 pt-0 flex justify-between items-center">
                        <div className="font-bold text-lg">
                          ${service.price}
                          <span className="text-sm font-normal text-muted-foreground ml-1">/{service.priceUnit.replace('per_', '')}</span>
                        </div>
                      </CardFooter>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed">
              <p className="text-muted-foreground">No featured services found.</p>
            </div>
          )}
          
          <div className="mt-8 flex justify-center sm:hidden">
            <Link href="/services">
              <Button variant="outline" className="w-full">
                View all services
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
